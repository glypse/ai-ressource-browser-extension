export function setupCounter(element: HTMLButtonElement) {
	let counter = 0;
	function setCounter(count: number) {
		counter = count;
		element.innerHTML = `count is ${String(counter)}`;
	}
	element.addEventListener("click", () => {
		setCounter(counter + 1);
	});
	setCounter(0);
}
