export default function EmptyState({ icon: Icon, message, children }) {
  return (
    <div className="empty-state">
      <Icon size={36} weight="light" aria-hidden="true" />
      <p>{message}</p>
      {children}
    </div>
  );
}
