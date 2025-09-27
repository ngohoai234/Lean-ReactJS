import React from "react";

type HeavyComponentProps = {
  keyword: string; // Example prop to demonstrate re-rendering on
};

const HeavyComponent: React.FC<HeavyComponentProps> = ({ keyword }) => {
  const init = performance.now();
  while (performance.now() - init < 100) {}
  return (
    <div>
      <h1>This is a heavy component</h1>
      <p>It does a lot of things...</p>
      <p>Keyword: {keyword}</p>
    </div>
  );
};

export default React.memo(HeavyComponent);
