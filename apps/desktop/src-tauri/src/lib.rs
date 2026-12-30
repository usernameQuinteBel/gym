#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Linux (WebKitGTK): de DMA-BUF-renderer geeft op veel systemen (zeker met NVIDIA,
    // Wayland of Fedora) haperend of traag beeld. Uitzetten, tenzij de gebruiker het zelf instelt.
    #[cfg(target_os = "linux")]
    {
        if std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() {
            std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
        }
    }

    tauri::Builder::default()
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            // Ingebouwde updater: alleen als de build een publieke sleutel meekreeg (zie desktop-app.yml)
            #[cfg(desktop)]
            {
                if app.config().plugins.0.contains_key("updater") {
                    app.handle().plugin(tauri_plugin_updater::Builder::new().build())?;
                }
            }
            let _ = app;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("fout bij het starten van Gym");
}
