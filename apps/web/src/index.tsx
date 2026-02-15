/* @refresh reload */
import { render } from "solid-js/web";
import "./styles/reset.css";
import "./index.scss";
import Home from "./Home.tsx";

const root = document.getElementById("root");

render(() => <Home />, root!);
