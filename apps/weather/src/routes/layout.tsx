import type { JSX } from "solid-js";
import AddCityDrawer from "./_components/AddCity/AddCityDrawer.tsx";

interface RootLayoutProps {
	children?: JSX.Element;
}

export default function RootLayout(props: RootLayoutProps): JSX.Element {
	return (
		<>
			{props.children}
			<AddCityDrawer />
		</>
	);
}
