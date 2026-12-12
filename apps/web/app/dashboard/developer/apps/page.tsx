import { Submissions, type ListProps } from "../../../_workflow/list";
export default function Page(props: ListProps) {
  return <Submissions {...props} review={false} />;
}
