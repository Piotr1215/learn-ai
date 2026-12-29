// Attach the shared, zero-based job trail without changing an activity's state.
export const withTrail = (activity, stages, index = (state) => state.at ?? 0) => {
  const draw = activity.draw.bind(activity);
  activity.draw = (...args) => {
    const view = draw(...args);
    const at = Math.max(0, Math.min(stages.length - 1, Number(index(args[0])) || 0));
    return { ...view, path: stages, at };
  };
  return activity;
};
