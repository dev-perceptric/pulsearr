import React from "react";

type Props = {
  color: "gold" | "white";
  border?: boolean;
  className?: string;
};
export const Paper = (props: Props) => {
  const className = props.className || "";
  return (
    <div
      {...props}
      className={[
        "py-4 px-8 rounded-lg",
        props.color === "white" ? "bg-[#17181B]" : "bg-[#1C2127]",
        className,
        props.border ? "border-2 border-solid border-[#2A2D33]" : "",
      ].join(" ")}
    />
  );
};

Paper.defaultProps = {
  color: "white",
  className: "",
};
