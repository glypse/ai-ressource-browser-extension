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

		const answerDivChild = answerDiv.children.item(0);
		if (!answerDivChild) {
			console.error("Answer element doesn't have the nested target child element");
			return;
		}

		function getAllText(element: Element) {
			let text = "";
			for (const child of element.childNodes) {
				if (child.nodeType === Node.TEXT_NODE) {
					text += child.textContent ?? "";
				} else if (child.nodeType === Node.ELEMENT_NODE) {
					text += getAllText(child as Element);
				}
			}
			return text;
		}

		function getWordsArray(input: string) {
			const segmenter = new Intl.Segmenter("en", { granularity: "word" });
			const segments = segmenter.segment(input);
			const words = Array.from(segments)
				.filter((segment) => segment.isWordLike)
				.map((segment) => segment.segment);
			return words;
		}

		function getSegmentsArray(input: string) {
			const segmenter = new Intl.Segmenter("en", { granularity: "word" });
			const segments = segmenter.segment(input);
			const words = Array.from(segments).map((segment) => segment.segment);
			return words.filter((word) => word.trim().length > 0);
		}

		const totalText = getAllText(answerDivChild);
		const textWords = getWordsArray(totalText);
		const textSegments = getSegmentsArray(totalText);

		const div = document.createElement("div");
		div.className = "injected-div"; // Add class for duplicate check
		div.textContent = `The answer has ${String(totalText.length)} letters, ${String(textSegments.length)} segments (${String(textWords.length)} of those are words)`;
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
				// Inefficient because redundant, but works, good enough for now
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
