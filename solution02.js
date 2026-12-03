(function (input) {
	function followProgram(input) {
		// Translate "oyrbgov" to [1, 2, 0, 4, 3, 1, 5]
		const program = input.split("").map(char => "roygbv".indexOf(char));

		let distance = 0;
		let currentColor = 0;
		for (let color of program) {
			let step = color - currentColor;

			// If we seem to have stayed in place or stepped back,
			// we actually jumped ahead to the next block of colors
			if (step <= 0) {
				step += 6;
			}

			distance += step;
			currentColor = color;
		}
		return distance;
	}

	return {
		part1: followProgram(input),
		part2: input.length * 6 - 5,
	};
})(document.body.innerText.trim())
