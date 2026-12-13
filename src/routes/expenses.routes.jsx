import { lazy } from "react";
import { Route } from "react-router-dom";
import { RequireAuth } from "react-auth-kit";
import RequirePermission from "@/components/RequirePermission";

const ExpenseCategories_List = lazy(() => import("@/pages/Expenses/Categories/List"));
const ExpenseCategories_Add = lazy(() => import("@/pages/Expenses/Categories/Add"));
const ExpenseCategories_Edit = lazy(() => import("@/pages/Expenses/Categories/Edit"));

const Expenses_List = lazy(() => import("@/pages/Expenses/List"));
const Expenses_Add = lazy(() => import("@/pages/Expenses/Add"));
const Expenses_Edit = lazy(() => import("@/pages/Expenses/Edit"));

export const expensesRoutes = (
  <>
    <Route
      path="/expenses/categories"
      element={
        <RequireAuth loginPath="/login">
          <RequirePermission module="financial" operation="read">
            <ExpenseCategories_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/expenses/categories/add"
      element={
        <RequireAuth loginPath="/login">
          <RequirePermission module="financial" operation="add">
            <ExpenseCategories_Add />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/expenses/categories/edit/:id"
      element={
        <RequireAuth loginPath="/login">
          <RequirePermission module="financial" operation="edit">
            <ExpenseCategories_Edit />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/expenses"
      element={
        <RequireAuth loginPath="/login">
          <RequirePermission module="financial" operation="read">
            <Expenses_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/expenses/add"
      element={
        <RequireAuth loginPath="/login">
          <RequirePermission module="financial" operation="add">
            <Expenses_Add />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/expenses/edit/:id"
      element={
        <RequireAuth loginPath="/login">
          <RequirePermission module="financial" operation="edit">
            <Expenses_Edit />
          </RequirePermission>
        </RequireAuth>
      }
    />
  </>
);
