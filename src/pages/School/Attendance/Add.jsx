import AttendanceFormDialog from "./AttendanceFormDialog";

const Add = ({ setItems, setLocalPagination, compact = false }) => (
  <AttendanceFormDialog
    mode="create"
    setItems={setItems}
    setLocalPagination={setLocalPagination}
    compact={compact}
  />
);

export default Add;
