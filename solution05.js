(function(input) {
	const buttons = input.split(" ").map(label => {
    const [a, b] = label.matchAll(/\d/g).map(Number);
		if (label.includes("*")) {
      return (x) => x * a;
    } else if (label.includes("/")) {
      return (x) => Math.floor(x / a);
    } else if (label.includes("->")) {
			const [aStr, bStr] = [a, b].map(n => n.toString());
      return (x) => Number(x.toString().replaceAll(aStr, bStr));
    } else if (label === "[oct]") {
      return (x) => Number(x.toString(8));
    } else if (label === "[bksp]") {
      return (x) => Math.floor(x / 10);
    } else {
      return (x) => x * 10 + a
    }
  });
  
  function sumOfReachableValues(buttonCount) {
    const allValues = new Set([0]);
    let queue = [0];
    for (let i = 0; i < buttonCount; i += 1) {
      const newValues = [];
      for (let value of queue) {
        for (let button of buttons) {
          const newValue = button(value);
          if (newValue <= 9999 && !allValues.has(newValue)) {
            allValues.add(newValue);
            newValues.push(newValue);
          }
        }
      }
			queue = newValues;
			if (queue.length === 0) {
        break;
      }
    }
    return [...allValues].reduce((sum, x) => sum + x);
  }
  
  return {
		partOne: sumOfReachableValues(3),
		partTwo: sumOfReachableValues(Infinity),
	};
})(document.body.innerText.trim())
