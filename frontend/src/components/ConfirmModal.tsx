// "Are you sure?" dialog before something is deleted (error prevention, user control).
import { Button, Modal } from 'react-bootstrap';

interface Props {
  show: boolean; title: string; body: string; confirmText: string;
  onConfirm: () => void; onCancel: () => void;
}

export function ConfirmModal({ show, title, body, confirmText, onConfirm, onCancel }: Props) {
  return (
    <Modal show={show} onHide={onCancel} centered>
      <Modal.Header closeButton><Modal.Title>{title}</Modal.Title></Modal.Header>
      <Modal.Body>{body}</Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm}>{confirmText}</Button>
      </Modal.Footer>
    </Modal>
  );
}
