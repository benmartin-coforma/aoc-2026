(function(input) {
	Object.defineProperties(Array.prototype, {
    sum: {
      configurable: true,
      value: function() { return this.reduce((s, x) => s + x, 0); }
    },
    product: {
      configurable: true,
      value: function() { return this.reduce((p, x) => p * x, 1); }
    },
    toJson: {
      configurable: true,
      value: function() { return JSON.stringify(this); }
    },
  });

  function solutionLength(grid) {
    const distances = new Map();
    for (let shelterLocation of findShelters(grid)) {
      distances.set(shelterLocation.toJson(), 0);
      const queue = [shelterLocation];
      while (queue.length > 0) {
        const location = queue.shift();
        const distance = distances.get(location.toJson());
        for (let [di, dj] of [[1,0], [0,1], [-1,0], [0,-1]]) {
          const [i, j] = [location[0] + di, location[1] + dj];
					const key = [i, j].toJson();
					if (grid[i][j] !== "#" && distances.get(key) === undefined) {
            distances.set(key, distance + 1);
            queue.push([i, j]);
          }
        }
      }
    }
    return findRobots(grid).map((loc) => distances.get(loc.toJson())).sum();
  }

  function findRobots(grid) { return findLocations(grid, "@"); }
  function findShelters(grid) { return findLocations(grid, "S"); }
  function findLocations(grid, char) {
    let locations = [];
    for (let i = 0; i < grid.length; i += 1) {
      for (let j = 0; j < grid[i].length; j += 1) {
        if (grid[i][j] === char) {
          locations.push([i, j]);
        }
      }
    }
    return locations;
  }

  const regions = input.split("\n\n")
  	.map(block => block.split("\n")
			.map(line => line.split("")));

	return {
    partOne: regions.map(solutionLength).product(),
    partTwo: "TODO",
	}
})(document.body.innerText.trim())
