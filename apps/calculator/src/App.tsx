import clsx from "clsx";
import { createSignal, Match, Switch } from "solid-js";
import classes from "./App.module.scss";

export default function App() {
	const [debug, setDebug] = createSignal(2);

	return (
		<div class={classes.root}>
			<div class={classes.top}>
				<div class={classes.show_input}>{/* input */}</div>
				<div class={classes.show_result}>{/* result */}</div>
				<div class={classes.rad_deg} />
			</div>
			<div class={classes.bottom}>
				<div class={classes.basicFunction}>
					<button type="button" aria-label="清除储存的数据" class={classes.mc} />
					<button type="button" aria-label="计算结果并加上已经储存的数字" class={classes.madd} />
					<button
						type="button"
						aria-label="计算结果并用已储存的数字减去现在的结果"
						class={classes.mminus}
					/>
					<button type="button" aria-label="读取存储的数据" class={classes.mr} />

					<Switch>
						<Match when={debug() === 1}>
							<button type="button" aria-label="删除" class={classes.del} />
						</Match>
						<Match when={debug() === 2}>
							<button type="button" aria-label="清除" class={classes.c} />
						</Match>
						<Match when={debug() === 3}>
							<button type="button" aria-label="全部清除" class={classes.ac} />
						</Match>
					</Switch>

					<button type="button" aria-label="正数负数" class={classes.neg} />
					<button type="button" aria-label="除" class={classes.div} />
					<button type="button" aria-label="乘" class={classes.mul} />

					<button type="button" aria-label="七" class={classes.digit7} />
					<button type="button" aria-label="八" class={classes.digit8} />
					<button type="button" aria-label="九" class={classes.digit9} />
					<button type="button" aria-label="减" class={classes.minus} />

					<button type="button" aria-label="四" class={classes.digit4} />
					<button type="button" aria-label="五" class={classes.digit5} />
					<button type="button" aria-label="六" class={classes.digit6} />
					<button type="button" aria-label="加" class={classes.add} />

					<button type="button" aria-label="一" class={classes.digit1} />
					<button type="button" aria-label="二" class={classes.digit2} />
					<button type="button" aria-label="三" class={classes.digit3} />
					<button type="button" aria-label="等于" class={classes.equal} />

					<button type="button" aria-label="零" class={classes.digit0} />
					<button type="button" aria-label="小数点" class={classes.dot} />
				</div>

				<div class={classes.extendFunction}>
					<button type="button" aria-label="替代三角函数" class={classes.second} />
					<button type="button" aria-label="左括号" class={classes.leftparen} />
					<button type="button" aria-label="右括号" class={classes.rightparen} />
					<button type="button" aria-label="百分号" class={classes.mod} />

					<button type="button" aria-label="倒数" class={classes.reci} />
					<button type="button" aria-label="平方" class={classes.x2} />
					<button type="button" aria-label="立方" class={classes.x3} />
					<button type="button" aria-label="乘幂" class={classes.yx} />

					<button type="button" aria-label="阶乘" class={classes.fac} />
					<button type="button" aria-label="平方根" class={classes.sqrt} />
					<button type="button" aria-label="根" class={classes.x_sqrt_y} />
					<button type="button" aria-label="对数" class={classes.log} />

					<Switch>
						<Match when={debug() === 1}>
							<button type="button" aria-label="正弦" class={classes.sin} />
						</Match>
						<Match when={debug() === 2}>
							<button type="button" aria-label="反正弦" class={classes.sin_reci} />
						</Match>
					</Switch>

					<Switch>
						<Match when={debug() === 1}>
							<button type="button" aria-label="余弦" class={classes.cos} />
						</Match>
						<Match when={debug() === 2}>
							<button type="button" aria-label="反余弦" class={classes.cos_reci} />
						</Match>
					</Switch>

					<Switch>
						<Match when={debug() === 1}>
							<button type="button" aria-label="正切" class={classes.tan} />
						</Match>
						<Match when={debug() === 2}>
							<button type="button" aria-label="反正切" class={classes.tan_reci} />
						</Match>
					</Switch>

					<Switch>
						<Match when={debug() === 1}>
							<button type="button" aria-label="自然对数" class={classes.ln} />
						</Match>
						<Match when={debug() === 2}>
							<button type="button" aria-label="以二为底的对数" class={classes.log2x} />
						</Match>
					</Switch>

					<Switch>
						<Match when={debug() === 1}>
							<button type="button" aria-label="双曲正弦" class={classes.sinh} />
						</Match>
						<Match when={debug() === 2}>
							<button type="button" aria-label="反双曲正弦" class={classes.sinh_reci} />
						</Match>
					</Switch>

					<Switch>
						<Match when={debug() === 1}>
							<button type="button" aria-label="双曲余弦" class={classes.cosh} />
						</Match>
						<Match when={debug() === 2}>
							<button type="button" aria-label="反双曲余弦" class={classes.cosh_reci} />
						</Match>
					</Switch>

					<Switch>
						<Match when={debug() === 1}>
							<button type="button" aria-label="双曲正切" class={classes.tanh} />
						</Match>
						<Match when={debug() === 2}>
							<button type="button" aria-label="反双曲正切" class={classes.tanh_reci} />
						</Match>
					</Switch>

					<Switch>
						<Match when={debug() === 1}>
							<button type="button" aria-label="指数" class={classes.ex} />
						</Match>
						<Match when={debug() === 2}>
							<button type="button" aria-label="二的次方" class={classes.twoc} />
						</Match>
					</Switch>

					<Switch>
						<Match when={debug() === 1}>
							<button type="button" aria-label="弧度" class={classes.rad} />
						</Match>
						<Match when={debug() === 2}>
							<button type="button" aria-label="度" class={classes.deg} />
						</Match>
					</Switch>
					<button type="button" aria-label="圆周率" class={classes.pi} />
					<button type="button" aria-label="EE" class={classes.ee} />
					<button type="button" aria-label="随机数" class={classes.rand} />
				</div>
			</div>
		</div>
	);
}
