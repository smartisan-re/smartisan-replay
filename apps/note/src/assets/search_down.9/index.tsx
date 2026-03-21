import classes from "./index.module.css";

export default function search_down() {
  return (
    <div class={classes.root}>
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} />
      ))}
    </div>
  );
}
