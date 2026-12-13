import {
  CheckCircleRounded,
  CloseRounded,
  SaveRounded,
  SendRounded,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import Loading from "@/components/Loading";
import PreparationDocumentView from "./PreparationDocumentView";
import LessonPickerSection from "./sections/LessonPickerSection";
import {
  AddLibraryResourceDialog,
  AssignmentDialog,
  RevisionRequestDialog,
} from "./sections/PreparationDialogs";
import PreparationHeaderAndWeek from "./sections/PreparationHeaderAndWeek";
import {
  PreparationPageWrapper,
  PreparationProgress,
  WizardSteps,
} from "./sections/PreparationPrimitives";
import StepOneContent from "./sections/StepOneContent";
import StepTwoContent from "./sections/StepTwoContent";
import { assignmentCount } from "./structuredPreparation.logic";
import { useStructuredPreparation } from "./useStructuredPreparation";

const StructuredPreparationForm = ({ mode = "create" }) => {
  const prep = useStructuredPreparation({ mode });

  if (prep.loading) return <Loading />;

  if (mode === "view") {
    return (
      <PreparationPageWrapper teacherPortal={prep.teacherPortal}>
        <PreparationDocumentView
          form={prep.form}
          subject={prep.subject}
          grade={prep.grade}
          lecture={prep.lecture}
          units={prep.units}
          lessons={prep.lessons}
          libraryItems={prep.libraryItems}
          existingFiles={prep.existingFiles}
          preparationRecord={prep.preparationRecord}
          preparationStatus={prep.preparationStatus}
          reviewNote={prep.reviewNote}
          canReview={prep.canReview}
          reviewing={prep.reviewing}
          onApprove={prep.handleApprovePreparation}
          onRequestRevision={prep.openRevisionDialog}
          isComplete={
            prep.teacherPortal ? prep.teacherPreparationComplete : undefined
          }
          showEditDelete={prep.teacherPortal}
          deleting={prep.deletingPreparation}
          onEdit={
            prep.teacherPortal && prep.preparationPermissions.edit
              ? prep.editCurrentPreparation
              : undefined
          }
          onDelete={
            prep.teacherPortal && prep.preparationPermissions.delete
              ? prep.deleteCurrentPreparation
              : undefined
          }
          onBack={prep.goBack}
        />

        <RevisionRequestDialog
          variant="view"
          open={prep.reviewDialog}
          reviewing={prep.reviewing}
          reviewDraft={prep.reviewDraft}
          onReviewDraftChange={prep.setReviewDraft}
          onClose={() => prep.setReviewDialog(false)}
          onSubmit={prep.handleRequestRevision}
        />
      </PreparationPageWrapper>
    );
  }

  return (
    <PreparationPageWrapper teacherPortal={prep.teacherPortal}>
      <Box dir="rtl" sx={{ pb: 4 }}>
        <PreparationHeaderAndWeek
          mode={mode}
          teacherPortal={prep.teacherPortal}
          statusMeta={prep.statusMeta}
          saving={prep.saving}
          hasSavedOnce={prep.hasSavedOnce}
          teacherPreparationComplete={prep.teacherPreparationComplete}
          preparationId={prep.preparationId}
          weekOf={prep.weekOf}
          currentWeek={prep.currentWeek}
          onWeekChange={prep.setWeekOf}
          reviewNote={prep.reviewNote}
          preparationStatus={prep.preparationStatus}
          canReview={prep.canReview}
          reviewing={prep.reviewing}
          onApprove={prep.handleApprovePreparation}
          onOpenRevision={prep.openRevisionDialog}
          onGoBack={prep.goBack}
        />

        <WizardSteps
          step={prep.step}
          onStep={prep.changeStep}
          stepTwoEnabled={Boolean(prep.preparationId) || mode !== "create"}
        />
        <PreparationProgress
          form={prep.form}
          step={prep.step}
          assignmentTotal={assignmentCount(prep.form)}
        />

        <Stack spacing={1.15} mt={1.05}>
          <LessonPickerSection
            canPickLecture={prep.canPickLecture}
            form={prep.form}
            lectures={prep.lectures}
            subject={prep.subject}
            grade={prep.grade}
            units={prep.units}
            lessons={prep.lessons}
            editable={prep.editable}
            curriculumLoading={prep.curriculumLoading}
            curriculumMessage={prep.curriculumMessage}
            onLectureChange={prep.handleLectureChange}
            onUnitChange={prep.handleUnitChange}
            onLessonSelect={prep.handleLessonSelection}
          />

          {prep.step === 1 ? (
            <StepOneContent
              form={prep.form}
              editable={prep.editable}
              suggestedObjectives={prep.suggestedObjectives}
              librarySearch={prep.librarySearch}
              libraryLoading={prep.libraryLoading}
              selectedLibraryItems={prep.selectedLibraryItems}
              filteredLibraryItems={prep.filteredLibraryItems}
              onUpdateForm={prep.updateForm}
              onUpdateObjective={prep.updateObjective}
              onDeleteObjective={prep.deleteObjective}
              onAddObjective={prep.addObjective}
              onLibrarySearchChange={prep.setLibrarySearch}
              onOpenLibraryDialog={() => prep.setLibraryDialog(true)}
              onToggleLibraryItem={prep.toggleLibraryItem}
            />
          ) : (
            <StepTwoContent
              form={prep.form}
              role={prep.role}
              editable={prep.editable}
              referenceLists={prep.referenceLists}
              existingFiles={prep.existingFiles}
              attachment={prep.attachment}
              onUpdateForm={prep.updateForm}
              onOpenAssignment={prep.openAssignment}
              onRemoveAssignment={prep.removeAssignment}
              onEditAssignment={prep.editAssignment}
              onNavigateAway={prep.navigateAway}
              onAttachmentChange={prep.handleAttachment}
            />
          )}

          {prep.validationErrors.length > 0 && (
            <Alert severity="error" sx={{ borderRadius: "14px" }}>
              <Typography sx={{ fontWeight: 900, mb: 0.5 }}>
                لا يمكن الإرسال:
              </Typography>
              <Stack spacing={0.35}>
                {prep.validationErrors.map((error) => (
                  <Button
                    key={error.target}
                    type="button"
                    onClick={() => prep.jumpToError(error)}
                    sx={{
                      justifyContent: "flex-start",
                      color: "inherit",
                      fontWeight: 800,
                      textTransform: "none",
                      p: 0,
                    }}
                  >
                    • {error.message} ← اذهب
                  </Button>
                ))}
              </Stack>
            </Alert>
          )}

          <Paper
            elevation={0}
            sx={{
              position: "sticky",
              bottom: 8,
              zIndex: 18,
              p: 1.05,
              border: "1px solid rgba(36,74,112,.11)",
              borderRadius: "17px",
              bgcolor: "rgba(255,253,250,.96)",
              backdropFilter: "blur(14px)",
              boxShadow: "0 12px 34px rgba(18,47,77,.12)",
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              gap={0.8}
            >
              <Stack direction={{ xs: "column", sm: "row" }} gap={0.7}>
                {prep.editable && (
                  <Button
                    variant="outlined"
                    startIcon={
                      prep.saving ? (
                        <CircularProgress size={16} />
                      ) : (
                        <SaveRounded />
                      )
                    }
                    disabled={prep.saving || prep.submitting || !prep.form.lecture}
                    onClick={() => prep.saveDraft()}
                    sx={{ fontWeight: 900, textTransform: "none" }}
                  >
                    حفظ كمسودة
                  </Button>
                )}
                {prep.editable && prep.step === 2 && (
                  <Button
                    variant="contained"
                    startIcon={
                      prep.submitting ? (
                        <CircularProgress size={16} color="inherit" />
                      ) : prep.teacherPortal ? (
                        <CheckCircleRounded />
                      ) : (
                        <SendRounded />
                      )
                    }
                    disabled={
                      prep.saving ||
                      prep.submitting ||
                      prep.resourceSaving ||
                      !prep.form.lecture
                    }
                    onClick={prep.handleSubmitForReview}
                    sx={{
                      fontWeight: 900,
                      textTransform: "none",
                      bgcolor: "var(--color-navy)",
                    }}
                  >
                    {prep.teacherPortal ? "حفظ التحضير" : "إرسال للمراجعة"}
                  </Button>
                )}
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} gap={0.7}>
                {prep.step === 2 && (
                  <Button
                    variant="text"
                    onClick={() => prep.changeStep(1)}
                    sx={{ fontWeight: 900, textTransform: "none" }}
                  >
                    السابق
                  </Button>
                )}
                {prep.step === 1 && prep.editable && (
                  <Button
                    variant="contained"
                    onClick={() => prep.changeStep(2)}
                    sx={{
                      fontWeight: 900,
                      textTransform: "none",
                      bgcolor: "var(--color-gold-dark)",
                    }}
                  >
                    متابعة
                  </Button>
                )}
                <Button
                  variant="text"
                  startIcon={<CloseRounded />}
                  onClick={prep.goBack}
                  sx={{
                    fontWeight: 900,
                    textTransform: "none",
                    color: "var(--color-muted)",
                  }}
                >
                  {prep.readOnly ? "عودة" : "إغلاق"}
                </Button>
              </Stack>
            </Stack>
          </Paper>
        </Stack>

        <RevisionRequestDialog
          variant="form"
          open={prep.reviewDialog}
          reviewing={prep.reviewing}
          reviewDraft={prep.reviewDraft}
          onReviewDraftChange={prep.setReviewDraft}
          onClose={() => prep.setReviewDialog(false)}
          onSubmit={prep.handleRequestRevision}
        />

        <AddLibraryResourceDialog
          open={prep.libraryDialog}
          librarySaving={prep.librarySaving}
          libraryDraft={prep.libraryDraft}
          onDraftChange={prep.setLibraryDraft}
          onClose={() => prep.setLibraryDialog(false)}
          onSave={prep.saveLibraryItem}
        />

        <AssignmentDialog
          assignmentDialog={prep.assignmentDialog}
          assignmentEditIndex={prep.assignmentEditIndex}
          assignmentDraft={prep.assignmentDraft}
          resourceSaving={prep.resourceSaving}
          examLoading={prep.examLoading}
          examOptions={prep.examOptions}
          projectLoading={prep.projectLoading}
          projectOptions={prep.projectOptions}
          role={prep.role}
          onDraftChange={prep.setAssignmentDraft}
          onClose={prep.closeAssignmentDialog}
          onAddExistingExam={prep.addExistingExam}
          onAddExistingProject={prep.addExistingProject}
          onAddCustom={prep.addCustomAssignment}
          onNavigateAway={prep.navigateAway}
        />
      </Box>
    </PreparationPageWrapper>
  );
};

export default StructuredPreparationForm;
