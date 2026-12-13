import { lazy } from "react";
import { Route } from "react-router-dom";
import { RequireAuth } from "react-auth-kit";
import RequirePermission from "@/components/RequirePermission";

const FeeConfigs_List = lazy(() => import("@/pages/Financials/FeeConfigs/List"));
const FeeConfigs_Add = lazy(() => import("@/pages/Financials/FeeConfigs/Add"));
const FeeConfigs_Edit = lazy(() => import("@/pages/Financials/FeeConfigs/Edit"));

const InstallmentPlans_List = lazy(() => import("@/pages/Financials/InstallmentPlans/List"));
const InstallmentPlans_Add = lazy(() => import("@/pages/Financials/InstallmentPlans/Add"));
const InstallmentPlans_Edit = lazy(() => import("@/pages/Financials/InstallmentPlans/Edit"));

const FinancialRecords_List = lazy(() => import("@/pages/Financials/StudentsFees/List"));
const FinancialRecords_Profile = lazy(() => import("@/pages/Financials/StudentsFees/Profile"));
const AllFinancialRecords_List = lazy(() => import("@/pages/Financials/AllRecords/List"));
const StudentFinancialMyRecord = lazy(() => import("@/pages/Student/Financials/MyRecord"));
const StudentFinancialMySummary = lazy(() => import("@/pages/Student/Financials/MySummary"));

const Discounts_List = lazy(() => import("@/pages/Financials/Discounts/List"));
const Discounts_Add = lazy(() => import("@/pages/Financials/Discounts/Add"));
const Discounts_Edit = lazy(() => import("@/pages/Financials/Discounts/Edit"));
const Discounts_BulkApply = lazy(() => import("@/pages/Financials/Discounts/BulkApply"));
const FeeItems_List = lazy(() => import("@/pages/Financials/FeeItems/List"));

const AdditionalFees_List = lazy(() => import("@/pages/Financials/AdditionalFees/List"));
const AdditionalFees_Add = lazy(() => import("@/pages/Financials/AdditionalFees/Add"));

const Bus_List = lazy(() => import("@/pages/Financials/Bus/List"));
const Bus_Profile = lazy(() => import("@/pages/Financials/Bus/Profile"));
const BusPlans_List = lazy(() => import("@/pages/Financials/BusPlans/List"));
const BusPlans_Add = lazy(() => import("@/pages/Financials/BusPlans/Add"));
const BusPlans_Edit = lazy(() => import("@/pages/Financials/BusPlans/Edit"));

const ModuleTrips_List = lazy(() => import("@/pages/Financials/Trips/ModuleList"));
const ModuleTrips_Add = lazy(() => import("@/pages/Financials/Trips/ModuleAdd"));
const ModuleTrips_Edit = lazy(() => import("@/pages/Financials/Trips/ModuleEdit"));
const ModuleTrips_Profile = lazy(() => import("@/pages/Financials/Trips/ModuleProfile"));
const Trips_List = lazy(() => import("@/pages/Financials/Trips/List"));
const Trips_Add = lazy(() => import("@/pages/Financials/Trips/Add"));
const Trips_Profile = lazy(() => import("@/pages/Financials/Trips/Profile"));

export const financialsRoutes = (
  <>
    <Route
      path="/financial/fee-configs"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="read"
          >
            <FeeConfigs_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/fee-configs/add"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="add"
          >
            <FeeConfigs_Add />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/fee-configs/edit/:id"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="edit"
          >
            <FeeConfigs_Edit />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/installment-plans"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="read"
          >
            <InstallmentPlans_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/installment-plans/add"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="add"
          >
            <InstallmentPlans_Add />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/installment-plans/edit/:id"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="edit"
          >
            <InstallmentPlans_Edit />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/records"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <FinancialRecords_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/all-records"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <AllFinancialRecords_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/all-records/:studentId"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <FinancialRecords_Profile />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/records/:studentId"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <FinancialRecords_Profile />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/records/me"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <StudentFinancialMyRecord />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/records/me/summary"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <StudentFinancialMySummary />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/discounts"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <Discounts_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/discounts/add"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="add"
          >
            <Discounts_Add />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/discounts/apply"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="edit"
          >
            <Discounts_BulkApply />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/discounts/edit/:id"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="edit"
          >
            <Discounts_Edit />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/fee-items"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <FeeItems_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/additional-fees"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <AdditionalFees_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/additional-fees/add"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="add"
          >
            <AdditionalFees_Add />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/bus-plans"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="read"
          >
            <BusPlans_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/bus-plans/add"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="add"
          >
            <BusPlans_Add />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/bus-plans/edit/:id"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="edit"
          >
            <BusPlans_Edit />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/bus"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <Bus_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/bus/:studentId"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <Bus_Profile />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/records/:studentId/bus"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <Bus_Profile />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/trips"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="read"
          >
            <ModuleTrips_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/trips/add"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="add"
          >
            <ModuleTrips_Add />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/trips/edit/:tripTemplateId"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="edit"
          >
            <ModuleTrips_Edit />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/trips/:tripTemplateId"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financialSettings"
            operation="read"
          >
            <ModuleTrips_Profile />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/records/:studentId/trips"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <Trips_List />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/records/:studentId/trips/add"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="add"
          >
            <Trips_Add />
          </RequirePermission>
        </RequireAuth>
      }
    />

    <Route
      path="/financial/records/:studentId/trips/:tripId"
      element={
        <RequireAuth loginPath="/">
          <RequirePermission
            module="financial"
            operation="read"
          >
            <Trips_Profile />
          </RequirePermission>
        </RequireAuth>
      }
    />
  </>
);

