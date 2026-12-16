type Activation = Pick<MouseEvent, "type" | "button" | "defaultPrevented">;

// Keyboard activation sends a primary click. Middle clicks use auxclick, which
// also fires for context menus. Never cancel or delay the actual navigation.
export function isLinkActivation(event: Activation) {
  return !event.defaultPrevented && ((event.type === "click" && event.button === 0)
    || (event.type === "auxclick" && event.button === 1));
}
