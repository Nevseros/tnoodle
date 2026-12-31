package org.worldcubeassociation.tnoodle.server.model

import java.util.Locale

enum class EventData(val id: String, val description: String, val scrambler: PuzzleData, val legalFormats: Set<FormatData>) {
    THREE(PuzzleData.THREE, FormatData.BIG_AVERAGE_FORMATS),
    TWO(PuzzleData.TWO, FormatData.BIG_AVERAGE_FORMATS),
    FOUR(PuzzleData.FOUR, FormatData.BIG_AVERAGE_FORMATS),
    FIVE(PuzzleData.FIVE, FormatData.BIG_AVERAGE_FORMATS),
    SIX(PuzzleData.SIX, FormatData.SMALL_AVERAGE_FORMATS),
    SEVEN(PuzzleData.SEVEN, FormatData.SMALL_AVERAGE_FORMATS),
    THREE_BLD("333bf", "3x3x3 Blindfolded", PuzzleData.THREE_BLD, FormatData.THREE_BLD_FORMATS),
    THREE_FM(PuzzleData.THREE_FMC, FormatData.SMALL_AVERAGE_FORMATS),
    THREE_OH("333oh", "3x3x3 One-Handed", PuzzleData.THREE, FormatData.BIG_AVERAGE_FORMATS),
    CLOCK(PuzzleData.CLOCK, FormatData.BIG_AVERAGE_FORMATS),
    FTO(PuzzleData.FTO, FormatData.BIG_AVERAGE_FORMATS),
    MEGA(PuzzleData.MEGA, FormatData.BIG_AVERAGE_FORMATS),
    PYRA(PuzzleData.PYRA, FormatData.BIG_AVERAGE_FORMATS),
    SKEWB(PuzzleData.SKEWB, FormatData.BIG_AVERAGE_FORMATS),
    SQ1(PuzzleData.SQ1, FormatData.BIG_AVERAGE_FORMATS),
    FOUR_BLD("444bf", "4x4x4 Blindfolded", PuzzleData.FOUR_BLD, FormatData.BIG_BLD_FORMATS),
    FIVE_BLD("555bf", "5x5x5 Blindfolded", PuzzleData.FIVE_BLD, FormatData.BIG_BLD_FORMATS),
    THREE_MULTI_BLD("333mbf", "3x3x3 Multiple Blindfolded", PuzzleData.THREE_BLD, FormatData.FULL_BLD_FORMATS);

    constructor(scrambler: PuzzleData, legalFormats: Set<FormatData>) : this(scrambler.id, scrambler.description, scrambler, legalFormats)

    fun localizedDescription(locale: Locale): String =
        if (locale.language == "ru") RUSSIAN_DESCRIPTIONS[id] ?: description else description

    companion object {
        val RUSSIAN_DESCRIPTIONS = mapOf(
            "333" to "Кубик 3x3x3",
            "222" to "Кубик 2x2x2",
            "444" to "Кубик 4x4x4",
            "555" to "Кубик 5x5x5",
            "666" to "Кубик 6x6x6",
            "777" to "Кубик 7x7x7",
            "333bf" to "3x3x3 вслепую",
            "333fm" to "3x3x3 на количество ходов",
            "333oh" to "3x3x3 одной рукой",
            "clock" to "Clock",
            "fto" to "FTO",
            "minx" to "Мегаминкс",
            "pyram" to "Пираминкс",
            "skewb" to "Скьюб",
            "sq1" to "Square-1",
            "444bf" to "4x4x4 вслепую",
            "555bf" to "5x5x5 вслепую",
            "333mbf" to "Мульти-блайнд"
        )

        val WCA_EVENTS = entries.associateBy { it.id }.toSortedMap()

        val ONE_HOUR_EVENTS = setOf(THREE_FM, THREE_MULTI_BLD)
        val ATTEMPT_BASED_EVENTS = setOf(THREE_FM, THREE_MULTI_BLD)
    }
}
