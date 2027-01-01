import { WarningCircle } from "@phosphor-icons/react";
import EmptyState from "./EmptyState";

export default function RetryError({ message, onRetry }) {
  return (
    <div role="alert">
      <EmptyState icon={WarningCircle} message={message}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          다시 시도
        </button>
      </EmptyState>
    </div>
  );
}
