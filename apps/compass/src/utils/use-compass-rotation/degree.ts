// Port of com.smartisanos.compass.model.Degree

export class Degree {
	degree: number;
	time: number;
	targetDegree = 0;
	stableDegree = Number.MAX_VALUE;

	constructor(degree: number, time: number = performance.now()) {
		this.degree = degree;
		this.time = time;
	}

	copy(): Degree {
		const next = new Degree(this.degree, this.time);
		next.targetDegree = this.targetDegree;
		next.stableDegree = this.stableDegree;
		return next;
	}
}
