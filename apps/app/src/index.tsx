import "./index.scss";
import * as Tnt from "@sos/app-tnt";
/* @refresh reload */
import { render } from "solid-js/web";

const root = document.getElementById("root");

render(() => <Tnt.App />, root!);
