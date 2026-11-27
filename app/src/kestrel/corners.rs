use ashpd::desktop::settings::Settings;
use futures_util::StreamExt;

use crate::events;
use crate::state::app;

const NAMESPACE: &str = "com.lantharos.kestrel";
const ROUNDED: &str = "rounded-window-corners";

async fn square(settings: &Settings) -> bool {
    settings
        .read::<bool>(NAMESPACE, ROUNDED)
        .await
        .is_ok_and(|rounded| !rounded)
}

/// Whether people turned rounded corners off on the desktop; never outside Luft.
pub async fn square_corners() -> bool {
    match Settings::new().await {
        Ok(settings) => square(&settings).await,
        Err(_) => false,
    }
}

fn apply(square: bool) {
    app().set_square_corners(square);
    app().emit(&events::CORNERS, &square);
}

/// Squares the window's corners while the desktop's are, and tells the page.
pub async fn follow() {
    let Ok(settings) = Settings::new().await else {
        return;
    };
    let Ok(mut changes) = settings
        .receive_setting_changed_with_args::<bool>(NAMESPACE, ROUNDED)
        .await
    else {
        return;
    };
    apply(square(&settings).await);
    while let Some(rounded) = changes.next().await {
        if let Ok(rounded) = rounded {
            apply(!rounded);
        }
    }
}
