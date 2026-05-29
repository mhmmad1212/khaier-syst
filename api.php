<?php
use App\Modules\USR\Controllers\AuthMeController;
use App\Modules\USR\Controllers\UserSettingsController;
use App\Modules\HR\Controllers\HrEmployeesController;
use App\Modules\SET\Controllers\HrSettingsController;
use App\Modules\SET\Controllers\DatabaseBrowserController;
use App\Modules\BEN\Controllers\BenFinancialController;

use Illuminate\Support\Facades\Route;
use App\Modules\SYS\Controllers\TenantResolveController;
use App\Modules\USR\Controllers\TenantLoginController;
use App\Modules\BEN\Controllers\BenDataController;
use App\Modules\BEN\Controllers\BenWriteController;
use App\Modules\BEN\Controllers\BenHealthConditionsController;
use App\Modules\BEN\Controllers\BenDependentsController;
use App\Modules\BEN\Controllers\BenBeneficiaryClassificationController;
use App\Modules\BEN\Controllers\BenDependentLookupsController;
use App\Modules\BEN\Controllers\BenProfileExtraController;
use App\Modules\BEN\Controllers\BenBankController;
use App\Modules\BEN\Controllers\BenHousingController;
use App\Modules\SET\Controllers\SettingsLocationController;
use App\Modules\SET\Controllers\BeneficiarySettingsController;
use App\Modules\SET\Controllers\HealthcareEntitySettingsController;
use App\Modules\SET\Controllers\EducationInstitutionSettingsController;

use App\Http\Controllers\Api\BEN\BeneficiaryFinancialRecordController;
Route::get('/tenant/resolve', TenantResolveController::class);
Route::post('/auth/login', TenantLoginController::class);

Route::get('/BEN/dashboard', [BenDataController::class, 'dashboard']);
Route::get('/BEN/beneficiaries', [BenDataController::class, 'beneficiaries']);
Route::get('/BEN/beneficiaries/{id}', [BenDataController::class, 'show']);
Route::get('/BEN/entities', [BenDataController::class, 'entities']);
Route::get('/BEN/lookups', [BenDataController::class, 'lookups']);

Route::post('/BEN/beneficiaries', [BenWriteController::class, 'storeBeneficiary']);
Route::post('/BEN/entities', [BenWriteController::class, 'storeEntity']);

Route::get('/BEN/sa-governorates', [BenDataController::class, 'saGovernorates']);
Route::get('/BEN/sa-localities', [BenDataController::class, 'saLocalities']);


Route::get('/SET/locations/lookups', [SettingsLocationController::class, 'lookups']);
Route::get('/SET/locations', [SettingsLocationController::class, 'index']);
Route::post('/SET/locations', [SettingsLocationController::class, 'store']);


Route::get('/SET/beneficiary-settings/fixed', [BeneficiarySettingsController::class, 'fixed']);
Route::get('/SET/beneficiary-settings/{section}', [BeneficiarySettingsController::class, 'index']);
Route::post('/SET/beneficiary-settings/{section}', [BeneficiarySettingsController::class, 'store']);
Route::patch('/SET/beneficiary-settings/{section}/{id}/toggle', [BeneficiarySettingsController::class, 'toggle']);


Route::get('/BEN/beneficiaries/{id}/health', [BenProfileExtraController::class, 'health']);
Route::post('/BEN/beneficiaries/{id}/health', [BenProfileExtraController::class, 'storeHealth']);
Route::get('/BEN/beneficiaries/{id}/attachments', [BenProfileExtraController::class, 'attachments']);
Route::post('/BEN/beneficiaries/{id}/attachments', [BenProfileExtraController::class, 'uploadAttachment']);


Route::get('/BEN/health-condition-lookups', [BenHealthConditionsController::class, 'lookups']);
Route::get('/BEN/beneficiaries/{id}/health-conditions', [BenHealthConditionsController::class, 'index']);
Route::post('/BEN/beneficiaries/{id}/health-conditions', [BenHealthConditionsController::class, 'store']);
Route::patch('/BEN/beneficiaries/{id}/health-conditions/{conditionId}', [BenHealthConditionsController::class, 'update']);
Route::delete('/BEN/beneficiaries/{id}/health-conditions/{conditionId}', [BenHealthConditionsController::class, 'destroy']);

Route::get('/SET/healthcare-entities', [HealthcareEntitySettingsController::class, 'index']);
Route::post('/SET/healthcare-entities', [HealthcareEntitySettingsController::class, 'store']);
Route::patch('/SET/healthcare-entities/{id}', [HealthcareEntitySettingsController::class, 'update']);
Route::patch('/SET/healthcare-entities/{id}/deactivate', [HealthcareEntitySettingsController::class, 'deactivate']);

Route::patch('/BEN/beneficiaries/{id}/health-conditions/{conditionId}/deactivate', [BenHealthConditionsController::class, 'destroy']);


Route::get('/SET/education-institutions', [EducationInstitutionSettingsController::class, 'index']);
Route::post('/SET/education-institutions', [EducationInstitutionSettingsController::class, 'store']);
Route::patch('/SET/education-institutions/{id}', [EducationInstitutionSettingsController::class, 'update']);
Route::patch('/SET/education-institutions/{id}/deactivate', [EducationInstitutionSettingsController::class, 'deactivate']);

Route::get('/BEN/dependent-lookups', [BenDependentsController::class, 'lookups']);
Route::get('/BEN/beneficiaries/{id}/family', [BenDependentsController::class, 'index']);
Route::post('/BEN/beneficiaries/{id}/family', [BenDependentsController::class, 'store']);
Route::patch('/BEN/beneficiaries/{id}/family/{dependentId}', [BenDependentsController::class, 'update']);
Route::patch('/BEN/beneficiaries/{id}/family/{dependentId}/deactivate', [BenDependentsController::class, 'deactivate']);

Route::get('/BEN/beneficiary-classification-lookups', [BenBeneficiaryClassificationController::class, 'lookups']);
Route::get('/BEN/beneficiaries/{id}/classification', [BenBeneficiaryClassificationController::class, 'show']);
Route::patch('/BEN/beneficiaries/{id}/classification', [BenBeneficiaryClassificationController::class, 'update']);


Route::get('/BEN/housing-lookups', [BenHousingController::class, 'lookups']);
Route::get('/BEN/beneficiaries/{id}/housing', [BenHousingController::class, 'show']);
Route::patch('/BEN/beneficiaries/{id}/housing', [BenHousingController::class, 'update']);
Route::get('/BEN/financial-lookups', [BenFinancialController::class, 'lookups']);
Route::get('/BEN/beneficiaries/{id}/financial', [BenFinancialController::class, 'index']);
Route::post('/BEN/beneficiaries/{id}/financial', [BenFinancialController::class, 'store']);
Route::patch('/BEN/beneficiaries/{id}/financial/{recordId}', [BenFinancialController::class, 'update']);
Route::patch('/BEN/beneficiaries/{id}/financial/{recordId}/deactivate', [BenFinancialController::class, 'deactivate']);

Route::get('/SET/database-browser/tables', [DatabaseBrowserController::class, 'tables']);
Route::get('/SET/database-browser/tables/{table}/structure', [DatabaseBrowserController::class, 'structure']);
Route::get('/SET/database-browser/tables/{table}/rows', [DatabaseBrowserController::class, 'rows']);

Route::get('/BEN/bank-lookups', [BenBankController::class, 'lookups']);
Route::get('/BEN/beneficiaries/{id}/bank', [BenBankController::class, 'bank']);
Route::patch('/BEN/beneficiaries/{id}/bank', [BenBankController::class, 'saveBank']);

Route::get('/SET/hr/{section}', [HrSettingsController::class, 'index']);
Route::post('/SET/hr/{section}', [HrSettingsController::class, 'store']);
Route::patch('/SET/hr/{section}/{id}', [HrSettingsController::class, 'update']);
Route::patch('/SET/hr/{section}/{id}/toggle', [HrSettingsController::class, 'toggle']);

Route::get('/HR/employees/lookups', [HrEmployeesController::class, 'lookups']);
Route::get('/HR/employees', [HrEmployeesController::class, 'index']);
Route::post('/HR/employees', [HrEmployeesController::class, 'store']);
Route::get('/HR/employees/{id}', [HrEmployeesController::class, 'show']);
Route::patch('/HR/employees/{id}', [HrEmployeesController::class, 'update']);
Route::patch('/HR/employees/{id}/delete', [HrEmployeesController::class, 'delete']);

Route::get('/SET/users/permissions/lookups', [UserSettingsController::class, 'permissionLookups']);
Route::get('/SET/users/permission-groups', [UserSettingsController::class, 'permissionGroups']);
Route::post('/SET/users/permission-groups', [UserSettingsController::class, 'storePermissionGroup']);
Route::get('/SET/users/permission-groups/{id}', [UserSettingsController::class, 'showPermissionGroup']);
Route::patch('/SET/users/permission-groups/{id}', [UserSettingsController::class, 'updatePermissionGroup']);
Route::get('/SET/users/app-users/lookups', [UserSettingsController::class, 'appUserLookups']);
Route::get('/SET/users/app-users', [UserSettingsController::class, 'appUsers']);
Route::post('/SET/users/app-users', [UserSettingsController::class, 'storeAppUser']);
Route::patch('/SET/users/app-users/{id}', [UserSettingsController::class, 'updateAppUser']);
Route::get('/SET/beneficiaries/{section}', [BeneficiarySettingsController::class, 'index'])->where('section', 'housing-conditions|payment-methods');
Route::post('/SET/beneficiaries/{section}', [BeneficiarySettingsController::class, 'store'])->where('section', 'housing-conditions|payment-methods');
Route::patch('/SET/beneficiaries/{section}/{id}/toggle', [BeneficiarySettingsController::class, 'toggle'])->where('section', 'housing-conditions|payment-methods');
Route::get('/auth/me', [AuthMeController::class, 'me']);


Route::prefix('BEN')->group(function () {
    Route::get('beneficiaries/{beneficiary}/financial-records', [BeneficiaryFinancialRecordController::class, 'index']);
    Route::post('beneficiaries/{beneficiary}/financial-records', [BeneficiaryFinancialRecordController::class, 'store']);
    Route::put('beneficiaries/{beneficiary}/financial-records/{record}', [BeneficiaryFinancialRecordController::class, 'update']);
    Route::delete('beneficiaries/{beneficiary}/financial-records/{record}', [BeneficiaryFinancialRecordController::class, 'destroy']);
});
