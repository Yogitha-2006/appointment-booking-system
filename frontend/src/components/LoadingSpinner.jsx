export default function LoadingSpinner({ text = 'Loading...' }) {
  return (
    <div className="spinner-wrap">
      <div className="spinner" aria-label="Loading" />
      <span>{text}</span>
    </div>
  );
}
