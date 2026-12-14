namespace DiscordApp.Tests;

public class UserSearchServiceTests : ServiceTests
{
    [Test]
    public async Task Search_TagPrefixExcludesSearcherAndNonMatchingTags()
    {
        var result = await new UserSearchService(Users).SearchByUsernameAsync(new() { Query = " Alex#12 " }, "a");
        Assert.That(result.Value!.Items.Select(user => user.Id), Is.EqualTo(new[] { "b" }));
    }

    [Test]
    public async Task Search_RejectsMultipleTagSeparators()
    {
        var result = await new UserSearchService(Users).SearchByUsernameAsync(new() { Query = "Alex#1#2" }, "a");
        Assert.That(result.Type, Is.EqualTo(ResultType.BadRequest));
    }

    [TestCase(null, false, "", "")]
    [TestCase(" Alex ", false, "Alex", "")]
    [TestCase(" Alex#12 ", true, "Alex", "12")]
    [TestCase("Alex#", true, "Alex", "")]
    public void ParseQuery_TrimsAndSeparatesTag(string? query, bool hasTag, string name, string tag)
    {
        var parsed = UserSearchQueryValidator.ParseAndValidate(query);
        Assert.That(parsed.Value, Is.EqualTo(new ParsedUserSearchQuery(hasTag, name, tag)));
    }
}
