use futures_util::StreamExt;
use serde::{Deserialize, Serialize};
use std::time::Duration;
use tauri::Emitter;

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
                                        .map(|s| format!("{:.1} GB", s as f64 / (1024.0 * 1024.0 * 1024.0)))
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
                            last_error = Some(format!("Failed to parse Ollama JSON response from {}: {}", url, err));
                        }
                    }
                } else {
                    last_error = Some(format!("Ollama at {} returned HTTP status {}", url, resp.status()));
                }
            }
            Err(err) => {
                last_error = Some(format!("Native connection error to {}: {}", url, err));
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

#[derive(Deserialize)]
struct OllamaStreamChunk {
    message: Option<OllamaStreamMessage>,
}

#[derive(Deserialize)]
struct OllamaStreamMessage {
    content: Option<String>,
}

#[tauri::command]
async fn send_ollama_chat(
    window: tauri::Window,
    endpoint: Option<String>,
    payload: serde_json::Value,
    stream_id: String,
) -> Result<String, String> {
    let target_endpoint = endpoint.unwrap_or_else(|| "http://127.0.0.1:11434".to_string());
    let url = format!("{}/api/chat", target_endpoint.trim_end_matches('/'));

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(120))
        .build()
        .map_err(|e| format!("Failed to build Rust HTTP client: {}", e))?;

    let res = client
        .post(&url)
        .header("Content-Type", "application/json")
        .json(&payload)
        .send()
        .await
        .map_err(|e| format!("Native HTTP Request to {} failed: {}", url, e))?;

    if !res.status().is_success() {
        let err_text = res.text().await.unwrap_or_default();
        return Err(format!("Ollama server error: {}", err_text));
    }

    let mut stream = res.bytes_stream();
    let mut full_response = String::new();
    let event_name = format!("ollama-chunk-{}", stream_id);
    let mut buffer = String::new();

    while let Some(chunk_result) = stream.next().await {
        let chunk = chunk_result.map_err(|e| format!("Stream read error: {}", e))?;
        let text = String::from_utf8_lossy(&chunk);
        buffer.push_str(&text);

        while let Some(pos) = buffer.find('\n') {
            let line = buffer[..pos].trim().to_string();
            buffer = buffer[pos + 1..].to_string();

            if !line.is_empty() {
                if let Ok(parsed) = serde_json::from_str::<OllamaStreamChunk>(&line) {
                    if let Some(msg) = parsed.message {
                        if let Some(content) = msg.content {
                            full_response.push_str(&content);
                            let _ = window.emit(&event_name, content);
                        }
                    }
                }
            }
        }
    }

    Ok(full_response)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![check_ollama, send_ollama_chat])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
