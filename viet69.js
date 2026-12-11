// =============================================================================
// CONFIGURATION & METADATA (Cập nhật cho viet69.be)
// =============================================================================

const BASE_URL = "https://viet69.be";

function getManifest() {
    return JSON.stringify({
        "id": "viet69",
        "name": "Viet69",
        "version": "1.0.0",
        "baseUrl": BASE_URL,
        "iconUrl": "",
        "isEnabled": true,
        "isAdult": true,
        "type": "MOVIE",
        "playerType": "exoplayer",
        "layoutType": "HORIZONTAL"
    });
}

function getHomeSections() {
    // TODO: Đối chiếu slug thực tế trên thanh điều hướng / menu của viet69.be
    return JSON.stringify([
        { slug: 'home', title: 'Phim Mới', type: 'Grid', path: '' }
    ]);
}

function getPrimaryCategories() {
    // TODO: Thay bằng danh mục thực tế của viet69.be nếu cần hiển thị trên app
    return JSON.stringify([]);
}

function getFilterConfig() {
    return JSON.stringify({});
}

// =============================================================================
// URL GENERATION
// =============================================================================

function getUrlList(slug, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;

    // TODO: Kiểm tra cấu trúc phân trang thực tế của viet69.be (ví dụ: /page/2/ hoặc ?page=2)
    if (slug === '' || slug === 'home') {
        return page > 1 ? BASE_URL + "/page/" + page + "/" : BASE_URL + "/";
    }

    return page > 1
        ? BASE_URL + "/" + slug + "/page/" + page + "/"
        : BASE_URL + "/" + slug + "/";
}

function getUrlSearch(keyword, filtersJson) {
    var filters = JSON.parse(filtersJson || "{}");
    var page = filters.page || 1;
    var q = encodeURIComponent(keyword.trim());

    // TODO: Kiểm tra tham số tìm kiếm thực tế của viet69.be (ví dụ: /?s=... hoặc /search/...)
    var url = BASE_URL + "/?s=" + q;
    if (page > 1) {
        url = BASE_URL + "/page/" + page + "/?s=" + q;
    }
    return url;
}

function getUrlDetail(slug) {
    if (!slug) return "";
    if (slug.indexOf("http") === 0) return slug;
    if (slug.charAt(0) !== '/') slug = '/' + slug;
    return BASE_URL + slug;
}

function getUrlCategories() { return ""; }
function getUrlCountries() { return ""; }
function getUrlYears() { return ""; }

// =============================================================================
// PARSERS (Cần đối chiếu HTML thực tế của viet69.be)
// =============================================================================

function stripTags(str) {
    return (str || "").replace(/<[^>]+>/g, '').trim();
}

function toAbsoluteUrl(rawUrl) {
    if (!rawUrl) return "";
    if (rawUrl.indexOf("http") === 0) return rawUrl;
    if (rawUrl.indexOf("//") === 0) return "https:" + rawUrl;
    if (rawUrl.charAt(0) !== '/') return BASE_URL + "/" + rawUrl;
    return BASE_URL + rawUrl;
}

function parseListResponse(html) {
    var items = [];

    // TODO: Đổi selector/class thẻ phim cho khớp HTML của viet69.be
    // Ví dụ bên dưới chỉ là mẫu fallback nếu dùng class tương tự
    var blocks = html.split('class="video-item"');

    for (var i = 1; i < blocks.length; i++) {
        var block = blocks[i];

        var linkMatch = block.match(/href=["']([^"']+)["']/i);
        var link = linkMatch ? toAbsoluteUrl(linkMatch[1]) : "";

        var titleMatch = block.match(/title=["']([^"']+)["']/i)
            || block.match(/<h[234][^>]*>([\s\S]*?)<\/h[234]>/i);
        var title = titleMatch ? stripTags(titleMatch[1]) : "";

        var thumbMatch = block.match(/data-src=["']([^"']+)["']/i)
            || block.match(/data-original=["']([^"']+)["']/i)
            || block.match(/<img[^>]*src=["']([^"']+)["']/i);
        var thumb = thumbMatch ? toAbsoluteUrl(thumbMatch[1]) : "";

        if (thumb.indexOf("data:image") === 0) thumb = "";

        if (link && title) {
            items.push({
                id: link,
                title: title,
                posterUrl: thumb,
                backdropUrl: thumb
            });
        }
    }

    return JSON.stringify({
        items: items,
        pagination: {
            currentPage: 1,
            totalPages: 1
        }
    });
}

function parseSearchResponse(html) {
    return parseListResponse(html);
}

function parseMovieDetail(html) {
    try {
        var titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        var title = titleMatch ? stripTags(titleMatch[1]) : "";

        var ogImg = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
        var posterUrl = ogImg ? toAbsoluteUrl(ogImg[1]) : "";

        var canonicalMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)
            || html.match(/<meta[^>]*property=["']og:url["'][^>]*content=["']([^"']+)["']/i);
        var pageUrl = canonicalMatch ? canonicalMatch[1] : "";

        var servers = [];
        if (pageUrl) {
            servers.push({
                name: "Server #1",
                episodes: [{
                    id: pageUrl,
                    name: "Full",
                    slug: "full"
                }]
            });
        }

        return JSON.stringify({
            id: "",
            title: title,
            posterUrl: posterUrl,
            backdropUrl: posterUrl,
            description: "",
            servers: servers,
            quality: "HD",
            lang: "Vietsub",
            rating: 0,
            casts: "",
            director: "",
            country: "",
            category: "",
            status: "Full"
        });
    } catch (e) {
        return "null";
    }
}

// =============================================================================
// STREAM RESOLUTION
// =============================================================================

function parseDetailResponse(html, fetchedUrl) {
    try {
        // Trường hợp 1: Trang chi tiết có sẵn iframe hoặc link stream trực tiếp
        var iframeMatch = html.match(/<iframe[^>]*src=["']([^"']+)["']/i);
        if (iframeMatch && iframeMatch[1]) {
            return JSON.stringify({
                url: toAbsoluteUrl(iframeMatch[1]),
                isEmbed: true,
                headers: {
                    "Referer": BASE_URL + "/"
                }
            });
        }

        var directStream = html.match(/(https?:\/\/[^\s"'<>]+?\.(?:m3u8|mp4)(?:\?[^\s"'<>]*)?)/i);
        if (directStream && directStream[1]) {
            var streamUrl = directStream[1];
            var isHls = streamUrl.indexOf(".m3u8") !== -1;
            return JSON.stringify({
                url: streamUrl,
                isEmbed: false,
                mimeType: isHls ? "application/x-mpegURL" : "video/mp4",
                headers: {
                    "Referer": BASE_URL + "/"
                }
            });
        }

        // TODO: Nếu viet69.be tải player qua AJAX/API, cấu hình endpoint, postBody và headers tại đây
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    } catch (error) {
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}

function parseEmbedResponse(html, url) {
    try {
        var m3u8Match = html.match(/(https?:\/\/[^\s"'\\<>]+?\.m3u8[^\s"'\\<>]*)/i);
        if (m3u8Match && m3u8Match[1]) {
            return JSON.stringify({
                url: m3u8Match[1],
                isEmbed: false,
                mimeType: "application/x-mpegURL",
                headers: {
                    "Referer": url || (BASE_URL + "/")
                }
            });
        }

        var mp4Match = html.match(/(https?:\/\/[^\s"'\\<>]+?\.mp4[^\s"'\\<>]*)/i);
        if (mp4Match && mp4Match[1]) {
            return JSON.stringify({
                url: mp4Match[1],
                isEmbed: false,
                mimeType: "video/mp4",
                headers: {
                    "Referer": url || (BASE_URL + "/")
                }
            });
        }

        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    } catch (e) {
        return JSON.stringify({ url: "", isEmbed: false, headers: {} });
    }
}
