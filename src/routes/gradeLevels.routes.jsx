import { lazy } from "react";
import {
  Route,
} from "react-router-dom";

const GradeLevelsList = lazy(() => import("@/pages/GradeLevels/List"));

export const gradeLevelsRoutes = (
  <Route
    path="/school/grade-levels"
    element={
      <GradeLevelsList />
    }
  />
);
