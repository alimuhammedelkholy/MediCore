using MediCore.Application.Common.Interfaces;
using MediCore.Domain.Appointments;
using MediCore.Domain.Departments;
using MediCore.Domain.Doctors;
using MediCore.Domain.Identity;
using MediCore.Domain.Patients;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MediCore.Infrastructure.Persistence.Seed;

/// <summary>
/// Development-only sample data so the app is useful the first time it starts:
/// three users (one per role), a handful of departments and doctors, patients and a few weeks of appointments.
/// </summary>
public static class DemoDataSeeder
{
    public static async Task SeedAsync(
        AppDbContext db,
        IPasswordHasher hasher,
        IPatientNumberGenerator numbers,
        IDateTimeProvider clock,
        ILogger logger,
        CancellationToken ct)
    {
        if (!await db.Users.AnyAsync(ct))
        {
            db.Users.AddRange(
                User.Create("Amira Hassan", "admin@medicore.local", hasher.Hash("Admin#12345"), Role.Admin),
                User.Create("Youssef Nabil", "reception@medicore.local", hasher.Hash("Reception#12345"), Role.Receptionist),
                User.Create("Dr. Laila Mansour", "doctor@medicore.local", hasher.Hash("Doctor#12345"), Role.Doctor));
            await db.SaveChangesAsync(ct);
            logger.LogInformation("Seeded demo users.");
        }

        if (await db.Departments.AnyAsync(ct))
            return;

        var departments = SeedDepartments(db);
        await db.SaveChangesAsync(ct);

        var doctors = SeedDoctors(db, departments);
        await db.SaveChangesAsync(ct);

        var today = DateOnly.FromDateTime(clock.UtcNow);
        var patients = new List<Patient>();
        foreach (var person in PatientSamples)
        {
            patients.Add(Patient.Register(await numbers.NextAsync(ct), person.ToDetails(today), today));
        }
        db.Patients.AddRange(patients);
        await db.SaveChangesAsync(ct);

        SeedAppointments(db, doctors, patients, clock.UtcNow);
        await db.SaveChangesAsync(ct);

        logger.LogInformation(
            "Seeded {Departments} departments, {Doctors} doctors, {Patients} patients and sample appointments.",
            departments.Count, doctors.Count, patients.Count);
    }

    private static Dictionary<string, Department> SeedDepartments(AppDbContext db)
    {
        var list = new[]
        {
            Department.Create("Cardiology", "CARD", 30, "Heart and blood vessel care, including ECG and stress testing."),
            Department.Create("Pediatrics", "PED", 40, "Healthcare for babies, children and teenagers."),
            Department.Create("Orthopedics", "ORTH", 25, "Bones, joints and sports injuries."),
            Department.Create("Dermatology", "DERM", 15, "Skin, hair and nail conditions."),
            Department.Create("Neurology", "NEURO", 20, "Brain and nervous system disorders."),
            Department.Create("General Medicine", "GEN", 50, "First point of care for everyday health concerns.")
        };

        db.Departments.AddRange(list);
        return list.ToDictionary(d => d.Code);
    }

    private static List<Doctor> SeedDoctors(AppDbContext db, Dictionary<string, Department> departments)
    {
        var phoneCounter = 0;

        Doctor Make(string first, string last, string specialty, string license, string dept, decimal fee, string bio) =>
            Doctor.Create(first, last, $"{first}.{last}@medicore.local".ToLowerInvariant(),
                $"0100{++phoneCounter:D7}", specialty, license, departments[dept].Id, fee, bio);

        var list = new List<Doctor>
        {
            Make("Laila", "Mansour", "Cardiologist", "EG-CARD-1001", "CARD", 450, "Fifteen years in interventional cardiology."),
            Make("Karim", "Fathy", "Cardiologist", "EG-CARD-1002", "CARD", 400, "Focus on preventive cardiology and heart failure."),
            Make("Salma", "Ibrahim", "Pediatrician", "EG-PED-2001", "PED", 300, "Newborn care and childhood vaccinations."),
            Make("Omar", "Zaki", "Pediatrician", "EG-PED-2002", "PED", 300, "Child nutrition and growth."),
            Make("Hesham", "Fawzy", "Orthopedic Surgeon", "EG-ORTH-3001", "ORTH", 500, "Knee and shoulder surgery."),
            Make("Nour", "El-Din", "Dermatologist", "EG-DERM-4001", "DERM", 350, "Medical and cosmetic dermatology."),
            Make("Mona", "Saeed", "Neurologist", "EG-NEURO-5001", "NEURO", 480, "Headache, epilepsy and movement disorders."),
            Make("Tarek", "Abdel-Aziz", "General Practitioner", "EG-GEN-6001", "GEN", 200, "Family medicine and check-ups."),
            Make("Rania", "Gamal", "General Practitioner", "EG-GEN-6002", "GEN", 200, "Chronic disease follow-up.")
        };

        db.Doctors.AddRange(list);
        return list;
    }

    private static void SeedAppointments(AppDbContext db, List<Doctor> doctors, List<Patient> patients, DateTime now)
    {
        string[] reasons =
        [
            "Routine check-up", "Follow-up visit", "Chest pain evaluation", "Vaccination", "Knee pain",
            "Skin rash", "Recurring headaches", "Blood pressure review", "Lab results discussion", "Annual physical"
        ];
        int[] durations = [20, 30, 30, 45, 60];

        var random = new Random(2026);

        // Day offsets: a week of history, today, and two weeks ahead. Each doctor gets 2-3 visits per day.
        for (var dayOffset = -7; dayOffset <= 14; dayOffset++)
        {
            var day = now.Date.AddDays(dayOffset);
            if (day.DayOfWeek == DayOfWeek.Friday)
                continue;

            foreach (var doctor in doctors)
            {
                var visits = random.Next(2, 4);
                for (var i = 0; i < visits; i++)
                {
                    // Three hours apart and at most an hour long, so one doctor's visits never overlap.
                    var start = day.AddHours(8 + i * 3).AddMinutes(random.Next(0, 3) * 15);
                    var patient = patients[random.Next(patients.Count)];
                    var duration = durations[random.Next(durations.Length)];

                    var appointment = Appointment.Schedule(
                        patient.Id, doctor.Id, start, duration, reasons[random.Next(reasons.Length)], null,
                        bookedAtUtc: start.AddDays(-2));

                    ApplyStatus(appointment, start, now, random);
                    db.Appointments.Add(appointment);
                }
            }
        }
    }

    /// <summary>Past visits are mostly completed, upcoming ones mostly scheduled or confirmed.</summary>
    private static void ApplyStatus(Appointment appointment, DateTime start, DateTime now, Random random)
    {
        var roll = random.Next(100);

        if (start < now)
        {
            if (roll < 78) appointment.Complete();
            else if (roll < 90) appointment.MarkNoShow();
            else appointment.Cancel("Cancelled by the patient");
            return;
        }

        if (roll < 45) appointment.Confirm();
        else if (roll >= 92) appointment.Cancel("Patient asked to reschedule");
    }

    private sealed record PatientSample(
        string First, string Last, int BirthYear, int BirthMonth, int BirthDay, Gender Gender,
        string Phone, string? Blood, string? Allergies = null, string? Notes = null)
    {
        public PatientDetails ToDetails(DateOnly today) => new(
            First, Last, new DateOnly(BirthYear, BirthMonth, BirthDay), Gender, Phone,
            $"{First}.{Last}@example.com".ToLowerInvariant(), "Cairo, Egypt", null, Blood,
            $"{First} family contact", Phone[..^1] + "0", Allergies, Notes);
    }

    private static readonly PatientSample[] PatientSamples =
    [
        new("Ahmed", "Ali", 1985, 3, 14, Gender.Male, "01011122233", "O+"),
        new("Fatma", "Hussein", 1992, 7, 2, Gender.Female, "01022233344", "A+", "Penicillin"),
        new("Mahmoud", "Salah", 1978, 11, 23, Gender.Male, "01033344455", "B+"),
        new("Heba", "Mostafa", 2001, 1, 9, Gender.Female, "01044455566", "AB+"),
        new("Khaled", "Youssef", 1966, 5, 30, Gender.Male, "01055566677", "O-", null, "Hypertension, on medication"),
        new("Yasmin", "Adel", 1989, 9, 17, Gender.Female, "01066677788", "A-"),
        new("Mostafa", "Kamal", 2015, 4, 5, Gender.Male, "01077788899", "B-"),
        new("Dina", "Farouk", 2018, 12, 21, Gender.Female, "01088899900", "O+", "Peanuts"),
        new("Ibrahim", "Nasser", 1954, 8, 11, Gender.Male, "01099900011", "A+", null, "Type 2 diabetes"),
        new("Reem", "Abdallah", 1996, 2, 27, Gender.Female, "01110011122", "B+"),
        new("Hassan", "Ragab", 1982, 6, 6, Gender.Male, "01121122233", "O+"),
        new("Nadine", "Samir", 2009, 10, 15, Gender.Female, "01132233344", "AB-"),
        new("Sherif", "Mounir", 1973, 1, 19, Gender.Male, "01143344455", "A+", "Latex"),
        new("Aya", "Tawfik", 1999, 3, 3, Gender.Female, "01154455566", "O+"),
        new("Walid", "Sabry", 1960, 12, 1, Gender.Male, "01165566677", "B+", null, "Previous knee surgery"),
        new("Salma", "Anwar", 2012, 7, 28, Gender.Female, "01176677788", "A-"),
        new("Tamer", "Hosny", 1988, 4, 12, Gender.Male, "01187788899", "O-"),
        new("Mariam", "Lotfy", 1994, 9, 9, Gender.Female, "01198899900", "AB+"),
        new("Adel", "Shaker", 1971, 11, 5, Gender.Male, "01201011122", "B+", null, "Asthma"),
        new("Noha", "Fahmy", 1983, 5, 25, Gender.Female, "01212122233", "A+"),
        new("Bassem", "Wahba", 2005, 8, 18, Gender.Male, "01223233344", "O+"),
        new("Lamia", "Zayed", 1991, 2, 14, Gender.Female, "01234344455", "B-"),
        new("Gamal", "Ezzat", 1958, 10, 7, Gender.Male, "01245455566", "A+", "Aspirin", "Cardiac follow-up"),
        new("Sara", "Ghoneim", 2003, 6, 22, Gender.Female, "01256566677", "O+")
    ];
}
