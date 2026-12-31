// Runs before the page paints, so a saved theme never flashes the wrong colours.
try {
	const theme = localStorage.getItem("theme");
	if (theme === "light" || theme === "dark") {
		document.documentElement.dataset.theme = theme;
	}
} catch {
	// Storage is blocked. The system theme still applies.
}
