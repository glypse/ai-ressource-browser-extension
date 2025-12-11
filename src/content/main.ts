import ecologits from "@genai-impact/ecologits.js";
import { Tiktoken } from "js-tiktoken/lite";
import o200k_base from "js-tiktoken/ranks/o200k_base";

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

/* function getSegmentsArray(input: string) {
	const segmenter = new Intl.Segmenter("en", { granularity: "word" });
	const segments = segmenter.segment(input);
	const words = Array.from(segments).map((segment) => segment.segment);
	return words.filter((word) => word.trim().length > 0);
} */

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

		const answerDivChildFooter = answerDiv.children.item(1);
		if (!answerDivChildFooter) {
			console.error("Answer element doesn't have the nested target child element");
			return;
		}

		const totalText = getAllText(answerDivChild);

		// Currently, the free plan on the chatGPT website uses gpt-4o and 4o-mini,
		// which are using the o200k_base. Hardcoding this isn't perfect, but good enough for now.
		const enc = new Tiktoken(o200k_base);
		const tokens = enc.encode(totalText);
		const impact = tokensToImpact(tokens.length);

		const usedSource = getWordsArray(getAllText(answerDivChildFooter))[0];
		const displayedTextwWhenUsedSource = "It also used sources, which used a lot more ressources.";

		const div = document.createElement("div");
		div.className =
			"injected-div corner-superellipse/1.1 text-xs w-fit relative rounded-[10px] px-3 py-1.5 data-[multiline]:py-3 max-w-[var(--user-chat-width,70%)]"; // Add injected-div for duplicate check
		div.textContent = `The answer contains ${String(tokens.length)} tokens. Impacts: ${JSON.stringify(impact)}`;
		if (usedSource) {
			div.textContent += " " + displayedTextwWhenUsedSource;
		}
		div.style.cssText = "background-color: var(--green-theme-user-msg-bg);";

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

function tokensToImpact(tokensAmount: number) {
	const impacts = ecologits.computeLlmImpacts("openai", "gpt-4o", tokensAmount, 5000); // Suppose average reponse time for now
	console.log(impacts);
	return impacts;
}
