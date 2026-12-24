/**
 * @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/ClockSmartisan/app/src/main/java/com/smartisanos/clock/fragment/AlarmFragment.java — remaining time in whole minutes
 * @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/ClockSmartisan/app/src/main/java/com/smartisanos/clock/ClockUtils.java — getAlarmLeftTimeString
 * @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/ClockSmartisan/app/src/main/res/values-zh-rCN/strings.xml — left_time*
 */
export function formatAlarmRemainingTime(milliseconds: number) {
	const totalMinutes = Math.floor(milliseconds / 60_000);
	if (totalMinutes < 1) return "还有不足 1 分钟";

	const hours = Math.floor(totalMinutes / 60);
	const minutes = totalMinutes % 60;
	if (hours === 0) return `还有 ${minutes} 分钟`;
	if (minutes === 0) return `还有 ${hours} 小时`;
	return `还有 ${hours} 小时 ${minutes} 分钟`;
}
