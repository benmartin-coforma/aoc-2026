(function(input) {
	function parse(input) {
		const values = input.split("\n").map(line => line.split(": ")[1]);
		const seed = values[0];
		const [start, length] = values.slice(1).map(Number);
		return { seed, start, length };
	}

	function getCharacter(seed, n) {
		if (n <= seed.length) {
			return seed[n - 1];
		}

		// How many steps of the algorithm were needed to produce this character?
		// Step X adds X characters,
		// so after step X the string is (seed length) + X * (X + 1) / 2 chars long.
		// Invert that equation with with the quadratic formula.
		// I wish I could have used a 0-based index to do away with these pesky -1s,
		// but instead I just fiddled with them until the formula worked.
		const step = Math.floor((1 + Math.sqrt(1 + 8 * (n - 1 - seed.length))) / 2);

		// In that block of new characters, what was this one's position?
		const position = n - seed.length - step * (step - 1) / 2;

		return getCharacter(seed, 2 * step - position);
	}

	function getPassword(seed, start, length) {
		return [...new Array(length)]
			.map((_, i) => getCharacter(seed, start + i))
			.join("");
	}

	const { seed, start, length } = parse(input);

	return {
		partOne: getPassword(seed, start, length),
		partTwo: getPassword(seed, start + 1e14, length),
	}
})(document.body.innerText.trim())
