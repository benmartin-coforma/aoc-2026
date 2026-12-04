(function(input) {
	function canBeWrittenWithInstructionLength(barCode, length) {
		for (let offset = 0; offset < length; offset += 1) {
			let color = undefined;
			for (let i = offset; i < barCode.length; i += length) {
				if (barCode[i] === "?")
					continue;
				else if (color && barCode[i] !== color)
					return false;
				else 
					color = barCode[i];
			}
		}
		return true;
	}

	function minInstructionLength(barCode) {
		for (let length = 1; length <= barCode.length; length += 1) {
			if (canBeWrittenWithInstructionLength(barCode, length))
				return length;
		}
	}

	const lines = input.split("\n");
	return {
		partOne: lines.map(minInstructionLength).reduce((sum, x) => sum + x),
		partTwo: minInstructionLength(lines.join("")),
	}
})(document.body.innerText.trim())
