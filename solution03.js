(function (input) {
	function countSquares(input, allowRotation) {
		const grid = input.split("\n").map(line => line.split(""));
		let count = 0;
		for (let i = 0; i < grid.length; i += 1) {
			for (let j = 0; j < grid[i].length; j += 1) {
				if (grid[i][j] !== "#") continue;
				for (let a = 1; a + j < grid[i].length; a += 1) {
					for (let b = 0; b + i < grid.length; b += 1) {
						if (!allowRotation && b > 0) continue;
						if (i + a + b >= grid.length) continue;
						if (j - b < 0) continue;
						if (grid[i+b][j+a] !== "#") continue;
						if (grid[i+a+b][j+a-b] !== "#") continue;
						if (grid[i+a][j-b] !== "#") continue;
						count += 1;
					}
				}
			}
		}
		return count;
	}

	/* That was a lot of index arithmetic, eh? Here's a map.
	 *  
	 *       (i,j)   a
	 *          #---------+
	 *          |         | b
	 *         a|         # (i+b,j+a)
	 *          |         |
	 *        b |         | a
	 *       #--+         |
	 *   (i+a,j-b)      b |
	 *                 #--+
	 *           (i+a+b,j+a-b)            
	 */

	return {
		part1: countSquares(input, false),
		part2: countSquares(input, true),
	};
})(document.body.innerText.trim())
