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

/* function getWordsArray(input: string) {
	const segmenter = new Intl.Segmenter("en", { granularity: "word" });
	const segments = segmenter.segment(input);
	const words = Array.from(segments)
		.filter((segment) => segment.isWordLike)
		.map((segment) => segment.segment);
	return words;
} */

/* function getSegmentsArray(input: string) {
	const segmenter = new Intl.Segmenter("en", { granularity: "word" });
	const segments = segmenter.segment(input);
	const words = Array.from(segments).map((segment) => segment.segment);
	return words.filter((word) => word.trim().length > 0);
} */

function dynamicToFixed(num: number, minConsecutiveNonZero = 2): string {
	let precision = 0;
	const maxPrecision = 10; // Safety limit to prevent infinite loop
	while (precision <= maxPrecision) {
		const str = num.toFixed(precision);
		const decimalPart = str.split(".")[1] || "";
		let count = 0;
		for (const char of decimalPart) {
			if (char !== "0") {
				count++;
				if (count >= minConsecutiveNonZero) {
					return str;
				}
			} else {
				count = 0;
			}
		}
		precision++;
	}
	// Fallback if no consecutive non-zero found within maxPrecision
	return num.toFixed(2);
}

function modifyDOM() {
	const answers = document.querySelectorAll('[data-turn="assistant"]');
	answers.forEach((answer) => {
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

		// Currently, the free plan on the chatGPT website uses gpt-5 falling back to gpt-4o,
		// which are using the o200k_base. Hardcoding this isn't perfect, but good enough for now.
		const enc = new Tiktoken(o200k_base);
		const tokens = enc.encode(totalText);
		const impact = tokensToImpact(tokens.length);

		const footerText = getAllText(answerDivChildFooter);
		const usedSource = footerText.includes("Sources") || footerText.includes("Quellen");
		const displayedTextwWhenUsedSource = "It also used sources, which used a lot more ressources.";

		const energy = dynamicToFixed(impact.energy.value) + impact.energy.unit;
		const gwp = dynamicToFixed(impact.gwp.value) + impact.gwp.unit;
		const water = impact.energy.value * 3.908;

		const bulbSentence = `That's like using a modern LED bulb for ${dynamicToFixed(5 / impact.energy.value / 60)} minutes.`;
		const toiletSentence = `That's equivalent to flushing the toilet ${dynamicToFixed(water / 9)} times.`;
		const trainSentence = `That's like riding an electric train for ${dynamicToFixed(impact.gwp.value / 10)}km.`;
		const equivalentSentences = [bulbSentence, toiletSentence, trainSentence];

		// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
		const existingDiv = answer.querySelector(".injected-div") as HTMLElement | null;
		let injectedDiv: HTMLElement;
		if (existingDiv) {
			injectedDiv = existingDiv;
		} else {
			injectedDiv = document.createElement("div");
			injectedDiv.className =
				"injected-div corner-superellipse/1.1 text-xs w-fit relative rounded-[10px] px-3 py-1.5 data-[multiline]:py-3 max-w-[var(--user-chat-width,70%)]";
			injectedDiv.style.cssText = "background-color: var(--green-theme-user-msg-bg);";
			answerDiv.appendChild(injectedDiv);
		}

		injectedDiv.textContent = `The answer contains ${String(tokens.length)} tokens.`;
		injectedDiv.textContent += " " + `That's ${energy}, ${dynamicToFixed(water)}L of water or ${gwp}.`;
		injectedDiv.textContent += " " + equivalentSentences[Math.floor(Math.random() * equivalentSentences.length)];
		if (usedSource) {
			injectedDiv.textContent += " " + displayedTextwWhenUsedSource;
		}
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
	subtree: true,
	attributes: true,
	characterData: true
});

function tokensToImpact(tokensAmount: number) {
	const impacts = ecologits.computeLlmImpacts("openai", "gpt-4o", tokensAmount, 5000); // Suppose average reponse time for now
	return impacts;
}
