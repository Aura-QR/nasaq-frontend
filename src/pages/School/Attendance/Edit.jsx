import AttendanceFormDialog from "./AttendanceFormDialog";

const Edit = ({ setItems, item }) => (
  <AttendanceFormDialog mode="edit" setItems={setItems} item={item} />
);

export default Edit;
