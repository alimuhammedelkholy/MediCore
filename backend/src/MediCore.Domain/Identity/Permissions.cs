namespace MediCore.Domain.Identity;

/// <summary>
/// Every permission the system knows about, and which role gets which. Permission names double as
/// authorization policy names on the API, so a controller action only needs the permission string.
/// </summary>
public static class Permissions
{
    public const string DashboardView = "dashboard.view";
    public const string DepartmentsView = "departments.view";
    public const string DepartmentsManage = "departments.manage";
    public const string DoctorsView = "doctors.view";
    public const string DoctorsManage = "doctors.manage";
    public const string PatientsView = "patients.view";
    public const string PatientsManage = "patients.manage";
    public const string AppointmentsView = "appointments.view";
    public const string AppointmentsManage = "appointments.manage";

    public static IReadOnlyList<string> All { get; } =
    [
        DashboardView,
        DepartmentsView, DepartmentsManage,
        DoctorsView, DoctorsManage,
        PatientsView, PatientsManage,
        AppointmentsView, AppointmentsManage
    ];

    private static readonly IReadOnlyList<string> ReceptionistPermissions =
    [
        DashboardView, DepartmentsView, DoctorsView,
        PatientsView, PatientsManage,
        AppointmentsView, AppointmentsManage
    ];

    private static readonly IReadOnlyList<string> DoctorPermissions =
    [
        DashboardView, DepartmentsView, DoctorsView,
        PatientsView,
        AppointmentsView, AppointmentsManage
    ];

    public static IReadOnlyList<string> For(Role role) => role switch
    {
        Role.Admin => All,
        Role.Receptionist => ReceptionistPermissions,
        Role.Doctor => DoctorPermissions,
        _ => []
    };

    public static bool IsGranted(Role role, string permission) => For(role).Contains(permission);
}
