const ProgressBar = ({ completed, total }) => {
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <div>
      <div
        className="progress"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Project progress"
      >
        <div className="progress__fill" style={{ width: `${percent}%` }} />
      </div>
      <p className="progress-label">
        <span>Progress</span>
        <span>
          {completed} of {total} completed
        </span>
      </p>
    </div>
  );
};

export default ProgressBar;
