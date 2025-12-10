function modifyDOM() {
	const answers = document.querySelectorAll('[data-turn="assistant"]');
	answers.forEach((answer) => {
		// Check if already modified to avoid duplicates
		if (answer.querySelector(".injected-div")) return;

		const answerDiv = answer.children.item(1)?.children.item(0);
		if (!answerDiv) {
			console.error("Answer element doesn't have the target child element");
			return;
		}

		const div = document.createElement("div");
		div.className = "injected-div"; // Add class for duplicate check
		div.textContent = `DOM modified by Fresh Chrome Extension boilerplate (I am in "popup.js")`;
		div.style.cssText =
			"background-color: orange; color: black; font-weight: bold; padding: 10px; box-sizing: border-box;";

		answerDiv.appendChild(div);
	});
}

// Run initially in case answers are already loaded
modifyDOM();

// Set up MutationObserver to watch for new answers
const observer = new MutationObserver((mutations) => {
	mutations.forEach((mutation) => {
		mutation.addedNodes.forEach((node) => {
			if (node.nodeType === Node.ELEMENT_NODE) {
				const element = node as Element;
				if (element.matches('[data-turn="assistant"]') || element.querySelector('[data-turn="assistant"]')) {
					modifyDOM();
				}
			}
		});
	});
});

observer.observe(document.body, {
	childList: true,
	subtree: true
});
