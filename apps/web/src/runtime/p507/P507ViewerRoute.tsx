import { ViewerPage, type ViewerRouteProps } from "../../pages/ViewerPage.tsx";
import { p507Viewer } from "./viewerAdapter.tsx";

export default function P507ViewerRoute(props: ViewerRouteProps) {
  return <ViewerPage adapter={p507Viewer} {...props} />;
}
