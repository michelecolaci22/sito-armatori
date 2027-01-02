using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using WebAppColax.Services;

var builder = WebApplication.CreateBuilder(args);

// The managed preview environment may not allow writes to the Windows user
// profile. Keep local antiforgery/authentication keys in a writable temp folder.
if (builder.Environment.IsDevelopment())
{
    builder.Logging.ClearProviders();
    builder.Logging.AddConsole();
    var dataProtectionPath = Path.Combine(builder.Environment.ContentRootPath, ".local-data-protection-keys");
    Directory.CreateDirectory(dataProtectionPath);
    builder.Services.AddDataProtection()
        .PersistKeysToFileSystem(new DirectoryInfo(dataProtectionPath));
}

// Add services to the container.
builder.Services.AddRazorPages(o => o.Conventions.AuthorizeFolder("/Staff"));
builder.Services.AddSingleton<WebAppColax.Services.BarcheService>();
builder.Services.AddSingleton<WebAppColax.Services.EmailSender>();
builder.Services.AddSingleton<CharterCalendar>();
builder.Services.AddAuthentication("CharterStaff").AddCookie("CharterStaff", options =>
{
    options.LoginPath = "/Staff/Accedi";
    options.AccessDeniedPath = options.LoginPath;
    options.Cookie.Name = "Armatori.CharterStaff";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
        ? CookieSecurePolicy.SameAsRequest
        : CookieSecurePolicy.Always;
    options.ExpireTimeSpan = TimeSpan.FromHours(8);
    options.SlidingExpiration = false;
    options.Events = new CookieAuthenticationEvents
    {
        OnValidatePrincipal = context =>
        {
            if (string.IsNullOrWhiteSpace(builder.Configuration["CharterCalendar:AdminPassword"]))
                context.RejectPrincipal();
            return Task.CompletedTask;
        }
    };
});
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
    {
        if (!HttpMethods.IsPost(context.Request.Method) ||
            !string.Equals(context.Request.Path.Value?.TrimEnd('/'), "/charter-yacht", StringComparison.OrdinalIgnoreCase))
            return RateLimitPartition.GetNoLimiter("other");

        var client = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(client, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 8,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0
        });
    });
    options.AddPolicy("CharterStaffLogin", context =>
    {
        if (!HttpMethods.IsPost(context.Request.Method))
            return RateLimitPartition.GetNoLimiter("browser");

        var client = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(client, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 6,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0
        });
    });
});
AdminSettings.Root = Path.Combine(builder.Environment.ContentRootPath, ".charter-data");
var app = builder.Build();

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseRouting();

app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.Use(async (context,next) =>
{
    if (context.Request.Path.StartsWithSegments("/Staff"))
        context.Response.Headers.CacheControl = "no-store";
    await next();
});

app.Use(async (context, next) =>
{
    var page = context.GetEndpoint()?.Metadata.GetMetadata<Microsoft.AspNetCore.Mvc.RazorPages.PageActionDescriptor>();
    if (page != null && !page.ViewEnginePath.StartsWith("/Staff/", StringComparison.OrdinalIgnoreCase)
        && AdminSettings.Maintenance)
    {
        context.Response.StatusCode = 503;
        context.Response.Headers.RetryAfter = "3600";
        context.Response.ContentType = "text/html; charset=utf-8";
        await context.Response.WriteAsync("<html lang='it'><meta name='viewport' content='width=device-width, initial-scale=1'><title>Armatori Salentini</title><body style='font:18px system-ui;text-align:center;background:#073942;color:white;padding:18vh 5%'>Armatori Salentini<h1>Sito in manutenzione</h1>Torneremo online a breve.</body></html>");
        return;
    }
    await next();
});

app.MapGet("/media/{file}", (string file) =>
{
    if (!System.Text.RegularExpressions.Regex.IsMatch(file, @"^[0-9a-f]{32}\.jpg$")) return Results.NotFound();
    var path = Path.Combine(AdminSettings.Root, "media", file);
    return File.Exists(path) ? Results.File(path, "image/jpeg") : Results.NotFound();
});
app.MapStaticAssets();
app.MapRazorPages()
   .WithStaticAssets();

app.Run();
