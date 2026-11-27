use sabine::prelude::*;
use serde::{Deserialize, Serialize};
use specta::Type;

use super::Nothing;
use crate::kestrel::{self, Palette};
use crate::looks::Looks;
use crate::state::app;

#[derive(Serialize, Type)]
struct LooksState {
    looks: Looks,
    palette: Option<Palette>,
    /// Whether the desktop's corners are square.
    square: bool,
}

#[derive(Deserialize, Type)]
struct SetLooks {
    looks: Looks,
}

async fn get(_: Nothing) -> Result<LooksState, BridgeError> {
    Ok(LooksState {
        looks: app().library.setting("looks").unwrap_or_default(),
        palette: kestrel::palette().await,
        square: kestrel::square_corners().await,
    })
}

fn set(request: SetLooks) -> Result<(), BridgeError> {
    app()
        .library
        .set_setting("looks", &request.looks)
        .map_err(|error| BridgeError::new(error.to_string()))
}

pub fn register(window: SabineWindow) -> SabineWindow {
    window
        .bridge_typed_async("looks.get", get)
        .bridge_typed("looks.set", set)
}
