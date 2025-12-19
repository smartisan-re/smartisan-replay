/* @refresh reload */
import { render } from "solid-js/web";
import "virtual:uno.css";
import "./index.css";
import Home from "./Home.tsx";

const root = document.getElementById("root");

render(() => <Home />, root!);
