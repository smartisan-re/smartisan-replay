import AppBrief from "@sos/app-app-store/routes/-components/AppBrief";
import AppDetailHeader from "@sos/app-app-store/routes/-components/AppDetailHeader";
import AppImages from "@sos/app-app-store/routes/-components/AppImages";
import { AppLayout } from "@sos/app-app-store/routes/-components/AppLayout";

export default function AppIdRoute() {
	return (
		<AppLayout.Main>
			<AppLayout.MainToolbar>应用</AppLayout.MainToolbar>
			<AppLayout.MainContent>
				<AppDetailHeader icon={""} name={"应用"} />
				<AppImages />
				<AppBrief content={<>TBD</>} />
			</AppLayout.MainContent>
		</AppLayout.Main>
	);
}
