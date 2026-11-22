#include <stdint.h>

#define LEVEL_ID          (*(const uint8_t *)0xA603)
#define LIVE_LIVES        (*(uint8_t *)0x4EAB)
#define LIVE_SCORE_LO     (*(uint8_t *)0x008D)
#define LIVE_SCORE_HI     (*(uint8_t *)0x008E)
#define LIVE_SCORE_TOP    (*(uint8_t *)0x00C6)
#define LIVE_BOOST        (*(uint8_t *)0x8016)
#define LIVE_BOOST_LO     (*(uint8_t *)0x8032)
#define LIVE_BOOST_HI     (*(uint8_t *)0x802E)
#define CAMPAIGN_COMPLETE 0xFFu
#define LIFE_CAP          8u

#pragma code-name("CAMPAIGN_CODE")
#pragma bss-name("CAMPAIGN_STATE")

uint8_t campaign_next;
uint8_t campaign_id;  /* Installed from the checked image before the first HUD. */
uint8_t campaign_score_lo;
uint8_t campaign_score_hi;
uint8_t campaign_score_top;
uint8_t campaign_deaths;
static uint8_t lives, boost, boost_lo, boost_hi;

void campaign_classify(void)
{
#if !CAMPAIGN_DEBUG_TERMINAL
    campaign_next = campaign_id + 1;
    if (campaign_next == CAMPAIGN_LEVEL_COUNT + 1) {
        campaign_next = CAMPAIGN_COMPLETE;
    }
#endif
}

void campaign_capture(void)
{
    campaign_score_lo = LIVE_SCORE_LO;
    campaign_score_hi = LIVE_SCORE_HI;
    campaign_score_top = LIVE_SCORE_TOP;
    lives = LIVE_LIVES;
    if (campaign_next >= 4 && !(campaign_next & 1) && lives < LIFE_CAP) {
        ++lives;
    }
    boost = LIVE_BOOST;
    boost_lo = LIVE_BOOST_LO;
    boost_hi = LIVE_BOOST_HI;
}

void campaign_install(void)
{
    campaign_id = LEVEL_ID;
    if (campaign_next != 0) {
        LIVE_SCORE_LO = campaign_score_lo;
        LIVE_SCORE_HI = campaign_score_hi;
        LIVE_SCORE_TOP = campaign_score_top;
        LIVE_LIVES = lives;
        LIVE_BOOST = boost;
        LIVE_BOOST_LO = boost_lo;
        LIVE_BOOST_HI = boost_hi;
        campaign_next = 0;
    }
}
