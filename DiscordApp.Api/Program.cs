
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using DiscordApp.Api.Hubs.Calling;
using DiscordApp.Api.Hubs.Messaging;
using DiscordApp.Application.contracts;
using DiscordApp.Application.Interfaces;
using DiscordApp.Application.Services;
using DiscordApp.Application.Services.AuthenticationServices;
using DiscordApp.Application.Services.CallingServices;
using DiscordApp.Application.Services.ChatServices;
using DiscordApp.Application.Services.UserSearchServices;
using DiscordApp.Domain.Models;
using DiscordApp.Infrastructure.DB;
using DiscordApp.Infrastructure.Email;
using DiscordApp.Server.DB;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// =============================
// Controllers & Swagger
// =============================
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "DiscordApp API",
        Version = "v1"
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter 'Bearer' followed by your token."
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

// =============================
// Database
// =============================
builder.Services.AddDbContext<AppDbContext>(options =>
{
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection"));
});

builder.Services.AddScoped<IAppDbContext>(
    sp => sp.GetRequiredService<AppDbContext>());

// =============================
// Database Initializer
// =============================
builder.Services.AddSingleton<DatabaseInitializer>();

// =============================
// CORS Configuration
// =============================
builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactClient", policy =>
    {
        policy
            .WithOrigins("http://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// =============================
// ASP.NET Core Identity
// =============================
builder.Services
    .AddIdentityCore<User>(options =>
    {
        options.User.RequireUniqueEmail = true;
        options.User.AllowedUserNameCharacters =
            "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._@+#";

        options.SignIn.RequireConfirmedEmail = true;

        options.Password.RequiredLength = 8;
        options.Password.RequireDigit = true;
        options.Password.RequireUppercase = true;
        options.Password.RequireLowercase = true;
        options.Password.RequireNonAlphanumeric = true;
    })
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<AppDbContext>()
    .AddSignInManager();

// =============================
// JWT Authentication
// =============================
builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme =
            JwtBearerDefaults.AuthenticationScheme;

        options.DefaultChallengeScheme =
            JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;

        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            ValidIssuer = builder.Configuration["JwtSettings:Issuer"],
            ValidAudience = builder.Configuration["JwtSettings:Audience"],

            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(
                    builder.Configuration["JwtSettings:Key"]
                    ?? throw new InvalidOperationException(
                        "JwtSettings:Key is missing.")
                )
            ),

            ClockSkew = TimeSpan.Zero
        };

        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken =
                    context.Request.Query["access_token"].ToString();

                var path = context.HttpContext.Request.Path;

                if (!string.IsNullOrEmpty(accessToken) &&
                    (path.StartsWithSegments("/hubs/direct-messages") ||
                     path.StartsWithSegments("/hubs/server-chats") ||
                     path.StartsWithSegments("/hubs/direct-calls") ||
                     path.StartsWithSegments("/hubs/server-voice")))
                {
                    context.Token = accessToken;
                }

                return Task.CompletedTask;
            },

            OnAuthenticationFailed = context =>
            {
                if (builder.Environment.IsDevelopment())
                {
                    Console.WriteLine(
                        $"JWT AUTHENTICATION FAILED: {context.Exception.Message}");
                }

                return Task.CompletedTask;
            },

            OnTokenValidated = context =>
            {
                if (context.Principal?.Identity is ClaimsIdentity identity &&
                    !identity.HasClaim(c =>
                        c.Type == ClaimTypes.NameIdentifier))
                {
                    var userId =
                        context.Principal.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                        ?? context.Principal.FindFirst("nameid")?.Value;

                    if (!string.IsNullOrEmpty(userId))
                    {
                        identity.AddClaim(
                            new Claim(ClaimTypes.NameIdentifier, userId));
                    }
                }

                return Task.CompletedTask;
            }
        };
    });

// =============================
// Application Services
// =============================
builder.Services.AddScoped<IAuthenticationService, AuthenticationService>();
builder.Services.AddScoped<IFriendRequestService, FriendRequestService>();
builder.Services.AddScoped<IFriendsService, FriendsService>();
builder.Services.AddScoped<IUserSearchService, UserSearchService>();
builder.Services.AddScoped<IEmailSender, SmtpEmailSender>();
builder.Services.AddScoped<IServerService, ServerService>();
builder.Services.AddScoped<IServerInviteService, ServerInviteService>();
builder.Services.AddScoped<IDirectMessageService, DirectMessagesService>();

builder.Services.AddSingleton<DirectCallStore>();
builder.Services.AddSingleton<ServerVoiceRooms>();
builder.Services.AddScoped<IDirectCallService, DirectCallService>();

// =============================
// SignalR
// =============================
builder.Services.AddSignalR();

var app = builder.Build();

// =============================
// Development Middleware
// =============================
if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();

    app.UseSwagger();

    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint(
            "/swagger/v1/swagger.json",
            "DiscordApp API V1");

        options.RoutePrefix = string.Empty;
    });
}

// =============================
// Database Initialization
// =============================
using (var scope = app.Services.CreateScope())
{
    var databaseInitializer =
        scope.ServiceProvider.GetRequiredService<DatabaseInitializer>();

    await databaseInitializer.InitializeAsync();
}

// =============================
// Roles Initialization
// =============================
using (var scope = app.Services.CreateScope())
{
    var roleManager =
        scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

    string[] defaultRoles = { "User", "Admin" };

    foreach (var role in defaultRoles)
    {
        if (!await roleManager.RoleExistsAsync(role))
        {
            await roleManager.CreateAsync(new IdentityRole(role));
        }
    }
}

// =============================
// HTTP Pipeline Configuration
// =============================
app.UseRouting();

app.UseCors("ReactClient");

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseAuthorization();
app.UseStaticFiles();

// =============================
// Endpoints
// =============================
app.MapControllers();

app.MapHub<DirectMessageHub>("/hubs/direct-messages");
app.MapHub<ServerHub>("/hubs/server-chats");
app.MapHub<DirectCallHub>("/hubs/direct-calls");
app.MapHub<ServerVoiceHub>("/hubs/server-voice");

app.Run();
