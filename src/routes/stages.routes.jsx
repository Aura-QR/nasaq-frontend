import { lazy } from "react";
import {
  Route,
} from "react-router-dom";

const StagesList = lazy(() => import("@/pages/Stages/List"));

export const stagesRoutes = (
  <Route
    path="/school/stages"
    element={
      <StagesList />
    }
  />
);
