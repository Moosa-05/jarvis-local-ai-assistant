use serde::{Deserialize, Serialize};
use std::time::Duration;
use tauri::Emitter;
use tokio::io::{AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader};
use tokio::net::TcpStream;

// ── DTO types ───────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OllamaModelDto {
    pub id: String,
    pub name: String,
    pub size: String,
    pub parameter_size: String,
    pub family: String,
    pub is_downloaded: bool,
    pub description: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OllamaCheckResult {
    pub is_connected: bool,
    pub endpoint: String,
    pub models: Vec<OllamaModelDto>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct OllamaTagDetails {
    parameter_size: Option<String>,
    family: Option<String>,
    format: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct OllamaTagModel {
    name: String,
    size: Option<u64>,
    details: Option<OllamaTagDetails>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct OllamaTagsResponse {
    models: Option<Vec<OllamaTagModel>>,
}

// ── check_ollama (uses reqwest - only GET /api/tags, no streaming) ──────────

#[tauri::command]
async fn check_ollama(endpoint: Option<String>) -> Result<OllamaCheckResult, String> {
    let target_endpoint = endpoint.unwrap_or_else(|| "http://127.0.0.1:11434".to_string());

    let endpoints_to_try = vec![
        target_endpoint.clone(),
        "http://127.0.0.1:11434".to_string(),
        "http://localhost:11434".to_string(),
    ];

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(5))
        .build()
        .map_err(|e| e.to_string())?;

    let mut last_error = None;

    for ep in endpoints_to_try {
        let url = format!("{}/api/tags", ep.trim_end_matches('/'));
        match client.get(&url).send().await {
            Ok(resp) => {
                if resp.status().is_success() {
                    match resp.json::<OllamaTagsResponse>().await {
                        Ok(data) => {
                            let models_raw = data.models.unwrap_or_default();
                            let models = models_raw
                                .into_iter()
                                .map(|m| {
                                    let size_gb = m
                                        .size
                                        .map(|s| {
                                            format!("{:.1} GB", s as f64 / (1024.0 * 1024.0 * 1024.0))
                                        })
                                        .unwrap_or_else(|| "Local".to_string());
                                    let param_size = m
                                        .details
                                        .as_ref()
                                        .and_then(|d| d.parameter_size.clone())
                                        .unwrap_or_else(|| "Local".to_string());
                                    let family = m
                                        .details
                                        .as_ref()
                                        .and_then(|d| d.family.clone())
                                        .unwrap_or_else(|| "ollama".to_string());
                                    let format = m
                                        .details
                                        .as_ref()
                                        .and_then(|d| d.format.clone())
                                        .unwrap_or_else(|| "gguf".to_string());

                                    OllamaModelDto {
                                        id: m.name.clone(),
                                        name: m.name.clone(),
                                        size: size_gb,
                                        parameter_size: param_size,
                                        family,
                                        is_downloaded: true,
                                        description: format!("Local model ({})", format),
                                    }
                                })
                                .collect();

                            return Ok(OllamaCheckResult {
                                is_connected: true,
                                endpoint: ep,
                                models,
                                error: None,
                            });
                        }
                        Err(err) => {
                            last_error = Some(format!(
                                "Failed to parse Ollama JSON from {}: {}",
                                url, err
                            ));
                        }
                    }
                } else {
                    last_error = Some(format!(
                        "Ollama at {} returned HTTP {}",
                        url,
                        resp.status()
                    ));
                }
            }
            Err(err) => {
                last_error = Some(format!("Connection error to {}: {}", url, err));
            }
        }
    }

    Ok(OllamaCheckResult {
        is_connected: false,
        endpoint: target_endpoint,
        models: vec![],
        error: last_error,
    })
}

// ── NDJSON streaming types ──────────────────────────────────────────────────

#[derive(Deserialize)]
struct OllamaStreamChunk {
    message: Option<OllamaStreamMessage>,
    done: Option<bool>,
}

#[derive(Deserialize)]
struct OllamaStreamMessage {
    content: Option<String>,
}

// ── send_ollama_chat ─────────────────────────────────────────────────────────
//
// Uses a raw tokio TcpStream instead of reqwest streaming.
//
// ROOT CAUSE OF PREVIOUS BUG:
//   reqwest 0.12 + hyper 1.x report "error decoding response body" when
//   Ollama closes the TCP connection after done=true without sending the
//   HTTP/1.1 chunked terminator (0\r\n\r\n). Node.js http module treats
//   EOF as a normal stream end; hyper's chunked decoder does not.
//
// FIX:
//   Raw TCP + manual HTTP/1.1 chunked-TE parser. Hyper is completely
//   bypassed. EOF = stream done, regardless of chunked terminator.

#[tauri::command]
async fn send_ollama_chat(
    window: tauri::Window,
    endpoint: Option<String>,
    payload: serde_json::Value,
    stream_id: String,
) -> Result<String, String> {
    let target_endpoint = endpoint.unwrap_or_else(|| "http://127.0.0.1:11434".to_string());
    let api_url = format!("{}/api/chat", target_endpoint.trim_end_matches('/'));

    // Parse host, port, path from URL
    let parsed_url = api_url
        .parse::<reqwest::Url>()
        .map_err(|e| format!("Invalid endpoint URL '{}': {}", api_url, e))?;

    let host = parsed_url.host_str().unwrap_or("127.0.0.1").to_string();
    let port = parsed_url.port().unwrap_or(11434);
    let path = parsed_url.path().to_string();

    // Host header (with port when non-standard)
    let host_header = match parsed_url.port() {
        Some(p) => format!("{}:{}", host, p),
        None => host.clone(),
    };

    // Serialize JSON payload to bytes
    let body_bytes = serde_json::to_vec(&payload)
        .map_err(|e| format!("Failed to serialize request payload: {}", e))?;

    // Raw HTTP/1.1 request:
    //   Connection: close → server closes TCP after response; gives us clean EOF
    //   Accept: application/x-ndjson → request NDJSON format explicitly
    let http_header = format!(
        "POST {} HTTP/1.1\r\nHost: {}\r\nContent-Type: application/json\r\nAccept: application/x-ndjson\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        path, host_header, body_bytes.len()
    );

    let event_name = format!("ollama-chunk-{}", stream_id);

    // Open raw TCP connection
    let tcp_stream = TcpStream::connect(format!("{}:{}", host, port))
        .await
        .map_err(|e| format!("TCP connection to {}:{} failed: {}", host, port, e))?;

    let (read_half, mut write_half) = tokio::io::split(tcp_stream);

    // Write HTTP request header + body
    write_half
        .write_all(http_header.as_bytes())
        .await
        .map_err(|e| format!("Failed to write HTTP headers: {}", e))?;
    write_half
        .write_all(&body_bytes)
        .await
        .map_err(|e| format!("Failed to write HTTP body: {}", e))?;
    write_half
        .flush()
        .await
        .map_err(|e| format!("Failed to flush HTTP request: {}", e))?;

    let mut reader = BufReader::new(read_half);

    // ── Read HTTP status line ───────────────────────────────────────────────
    let mut status_line = String::new();
    reader
        .read_line(&mut status_line)
        .await
        .map_err(|e| format!("Failed to read HTTP status line: {}", e))?;

    if !status_line.contains("200") {
        return Err(format!(
            "Ollama returned non-200 response: {}",
            status_line.trim()
        ));
    }

    // ── Read HTTP response headers ─────────────────────────────────────────
    let mut is_chunked = false;
    loop {
        let mut header_line = String::new();
        let n = reader
            .read_line(&mut header_line)
            .await
            .map_err(|e| format!("Failed to read response header: {}", e))?;
        if n == 0 {
            break;
        }
        let h = header_line.trim().to_lowercase();
        if h.is_empty() {
            break; // Blank line = end of headers
        }
        if h.contains("transfer-encoding") && h.contains("chunked") {
            is_chunked = true;
        }
    }

    // ── Streaming state ────────────────────────────────────────────────────
    let mut full_response = String::new();
    let mut pending_emit = String::new();
    let mut last_emit_time = std::time::Instant::now();
    let mut ndjson_buf = String::new();

    // ── Process all complete NDJSON lines in ndjson_buf ───────────────────
    // Returns true if done=true was detected (caller should return immediately)
    macro_rules! flush_ndjson {
        ($done_found:ident) => {
            let mut $done_found = false;
            'lines: while let Some(nl) = ndjson_buf.find('\n') {
                let line = ndjson_buf[..nl].trim().to_string();
                ndjson_buf = ndjson_buf[nl + 1..].to_string();

                if line.is_empty() {
                    continue 'lines;
                }

                if let Ok(chunk) = serde_json::from_str::<OllamaStreamChunk>(&line) {
                    if let Some(ref msg) = chunk.message {
                        if let Some(ref content) = msg.content {
                            if !content.is_empty() {
                                full_response.push_str(content);
                                pending_emit.push_str(content);
                            }
                        }
                    }

                    if chunk.done == Some(true) {
                        // Flush final emit and return
                        if !pending_emit.is_empty() {
                            let _ = window.emit(&event_name, pending_emit.clone());
                            pending_emit.clear();
                        }
                        $done_found = true;
                        break 'lines;
                    }
                }

                // Throttle: emit every 30ms or every 64 chars
                if !pending_emit.is_empty()
                    && (last_emit_time.elapsed() >= Duration::from_millis(30)
                        || pending_emit.len() >= 64)
                {
                    let _ = window.emit(&event_name, pending_emit.clone());
                    pending_emit.clear();
                    last_emit_time = std::time::Instant::now();
                }
            }
        };
    }

    // ── Read body ──────────────────────────────────────────────────────────
    if is_chunked {
        // HTTP/1.1 Chunked Transfer Encoding
        // Format per chunk: <hex_size>\r\n<data>\r\n
        // Final chunk:      0\r\n\r\n
        loop {
            // Read chunk-size line
            let mut size_line = String::new();
            let n = reader.read_line(&mut size_line).await.unwrap_or(0);
            if n == 0 {
                break; // EOF — connection closed by Ollama after done=true
            }

            // Parse hex size (ignore chunk extensions after ';')
            let hex = size_line.trim().split(';').next().unwrap_or("0");
            let chunk_size = usize::from_str_radix(hex, 16).unwrap_or(0);

            if chunk_size == 0 {
                break; // Terminating chunk
            }

            // Read exactly chunk_size bytes
            let mut data = vec![0u8; chunk_size];
            if reader.read_exact(&mut data).await.is_err() {
                break; // EOF mid-chunk — Ollama closed after done=true
            }

            // Skip CRLF trailing the chunk data
            let mut crlf = [0u8; 2];
            reader.read_exact(&mut crlf).await.ok();

            // Decode chunk to UTF-8 (lossy for safety)
            ndjson_buf.push_str(&String::from_utf8_lossy(&data));

            flush_ndjson!(done_found);
            if done_found {
                return Ok(full_response);
            }
        }
    } else {
        // Plain / identity body — read NDJSON lines directly
        loop {
            let mut line = String::new();
            match reader.read_line(&mut line).await {
                Ok(0) => break, // EOF
                Ok(_) => {
                    ndjson_buf.push_str(&line);
                    flush_ndjson!(done_found);
                    if done_found {
                        return Ok(full_response);
                    }
                }
                Err(e) => {
                    eprintln!("[Jarvis] Read error in plain body: {}", e);
                    break;
                }
            }
        }
    }

    // Flush anything remaining in pending_emit
    if !pending_emit.is_empty() {
        let _ = window.emit(&event_name, pending_emit);
    }

    Ok(full_response)
}

// ── Tauri entry point ────────────────────────────────────────────────────────

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![check_ollama, send_ollama_chat])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
