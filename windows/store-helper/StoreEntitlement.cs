// OCHAGWU Snake Store entitlement helper. Compile on Windows (.NET + Windows
// App SDK / CsWinRT) to builds/StoreEntitlement.exe; MSIX builder packages it
// beside the app exe; premium.js calls it via Neutralino os.execCommand.
// Usage: StoreEntitlement.exe check|buy  -> one JSON line {"premium":bool,"status":"..."}
// Add-on: durable productId "premium", Store ID 9NDVFGZ99667, $0.99 once.
using System;
using System.Diagnostics;
using System.Linq;
using System.Threading.Tasks;
using Windows.Services.Store;
using WinRT.Interop;

public static class StoreEntitlement
{
    public const string PremiumAddOnStoreId = "9NDVFGZ99667";
    public const string PremiumProductId = "premium";

    public static async Task<bool> IsPremiumAsync()
    {
        var ctx = StoreContext.GetDefault();
        StoreAppLicense lic = await ctx.GetAppLicenseAsync();
        return lic.AddOnLicenses.Values.Any(l =>
            l.IsActive && l.InAppOfferToken == PremiumProductId);
    }

    static IntPtr AppWindowHandle()
    {
        foreach (var p in Process.GetProcessesByName("OchagwuSnake"))
            if (p.MainWindowHandle != IntPtr.Zero) return p.MainWindowHandle;
        return Process.GetCurrentProcess().MainWindowHandle;
    }

    public static async Task<string> BuyPremiumAsync()
    {
        var ctx = StoreContext.GetDefault();
        InitializeWithWindow.Initialize(ctx, AppWindowHandle());
        StorePurchaseResult r = await ctx.RequestPurchaseAsync(PremiumAddOnStoreId);
        return r.Status.ToString();
    }

    public static async Task<int> Main(string[] args)
    {
        string status = "check"; bool premium = false;
        try {
            if (args.Length > 0 && args[0] == "buy") status = await BuyPremiumAsync();
            premium = await IsPremiumAsync();
        } catch (Exception ex) { status = "error:" + ex.GetType().Name; }
        Console.WriteLine("{\"premium\":" + (premium ? "true" : "false") +
                          ",\"status\":\"" + status + "\"}");
        return premium ? 0 : 1;
    }
}
