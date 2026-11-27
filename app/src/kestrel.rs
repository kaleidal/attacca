use std::collections::HashMap;

use ashpd::zbus::proxy::{Builder, CacheProperties};
use ashpd::zbus::{Connection, Proxy};
use futures_util::StreamExt;
use serde::Serialize;
use specta::Type;

use crate::events;
use crate::state::app;

const DESTINATION: &str = "com.lantharos.Kestrel";
const PATH: &str = "/com/lantharos/Kestrel/Appearance";
const INTERFACE: &str = "com.lantharos.Kestrel.Appearance";
const PROPERTIES: &str = "org.freedesktop.DBus.Properties";

/// The colours Luft's desktop builds from the wallpaper, for its light and dark styles.
#[derive(Clone, Debug, Serialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct Palette {
    pub light: HashMap<String, String>,
    pub dark: HashMap<String, String>,
}

async fn appearance(connection: &Connection) -> Option<Proxy<'static>> {
    Builder::new(connection)
        .destination(DESTINATION)
        .path(PATH)
        .interface(INTERFACE)
        .cache_properties(CacheProperties::No)
        .build()
        .await
        .ok()
}

async fn read(connection: &Connection) -> Option<Palette> {
    let proxy = appearance(connection).await?;
    Some(Palette {
        light: proxy.get_property("LightColors").await.ok()?,
        dark: proxy.get_property("DarkColors").await.ok()?,
    })
}

/// The desktop's palette; none outside Luft.
pub async fn palette() -> Option<Palette> {
    read(&Connection::session().await.ok()?).await
}

/// Tells the page whenever the desktop's palette changes, as it does with a new wallpaper.
pub fn follow() {
    sabine::async_runtime().spawn(async {
        let Ok(connection) = Connection::session().await else {
            return;
        };
        let Ok(properties) = Proxy::new(&connection, DESTINATION, PATH, PROPERTIES).await else {
            return;
        };
        let Ok(mut changes) = properties.receive_signal("PropertiesChanged").await else {
            return;
        };
        while changes.next().await.is_some() {
            if let Some(palette) = read(&connection).await {
                app().emit(&events::PALETTE, &palette);
            }
        }
    });
}
