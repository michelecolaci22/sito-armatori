using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.AspNetCore.RateLimiting;

namespace WebAppColax.Pages.Staff;

[AllowAnonymous]
[EnableRateLimiting("CharterStaffLogin")]
[ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
public class AccediModel(IConfiguration configuration) : PageModel
{
    [BindProperty, Required, StringLength(80)]
    public string Username { get; set; } = "";

    [BindProperty]
    [Required(ErrorMessage = "Inserisci la password.")]
    [StringLength(512, ErrorMessage = "Credenziali non valide.")]
    public string Password { get; set; } = "";

    public bool IsConfigured => !string.IsNullOrWhiteSpace(configuration["CharterCalendar:AdminPassword"]);

    public IActionResult OnGet() =>
        User.Identity?.IsAuthenticated == true ? RedirectToPage("/Staff/Index") : Page();

    public async Task<IActionResult> OnPostAsync()
    {
        var secret = configuration["CharterCalendar:AdminPassword"];
        if (string.IsNullOrWhiteSpace(secret))
            return Page();

        if (!ModelState.IsValid || !MatchesPassword(secret, Password) ||
            Username != (configuration["CharterCalendar:AdminUsername"] ?? "admin"))
        {
            // The posted secret must never be rendered back in the form.
            ModelState.Remove(nameof(Password));
            Password = "";
            ModelState.AddModelError(nameof(Password), "Credenziali non valide.");
            return Page();
        }

        var identity = new ClaimsIdentity(
            [new Claim(ClaimTypes.Name, "Staff Armatori Salentini")], "CharterStaff");
        await HttpContext.SignInAsync("CharterStaff", new ClaimsPrincipal(identity));
        return RedirectToPage("/Staff/Index");
    }

    private static bool MatchesPassword(string expected, string supplied) =>
        CryptographicOperations.FixedTimeEquals(
            SHA256.HashData(Encoding.UTF8.GetBytes(expected)),
            SHA256.HashData(Encoding.UTF8.GetBytes(supplied)));
}
