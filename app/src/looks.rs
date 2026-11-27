use serde::{Deserialize, Serialize};
use specta::Type;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub enum Theme {
    /// The desktop's light or dark style, in Luft's own colours where it has them.
    System,
    #[default]
    Ink,
    Paper,
    Pitch,
    Dusk,
    Moss,
}

/// How the interface looks.
#[derive(Clone, Debug, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct Looks {
    pub theme: Theme,
    /// A chosen accent as `#rrggbb`; without one, the theme's own.
    pub accent: Option<String>,
    /// Whether the playing song's cover tints the interface.
    pub cover: bool,
}

impl Default for Looks {
    fn default() -> Self {
        Self {
            theme: Theme::Ink,
            accent: None,
            cover: true,
        }
    }
}
