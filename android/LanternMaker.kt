package com.lanterns.lanternmaker

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

/**
 * Lantern Maker: a tiny Android app made of the ideas from the game.
 *
 *  - a jar of oil you can fill       (the memory jars)
 *  - lighting 10 lanterns at once    (the repeat machine)
 *  - numbers the screen remembers    (the switch that remembers)
 *
 * The lines between the two "spellbook" markers are the ones shown in the game's ending.
 */
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                LanternMaker()
            }
        }
    }
}

@Composable
fun LanternMaker() {
    // spellbook:start
    var lit by remember { mutableStateOf(0) }
    var oil by remember { mutableStateOf(3) }

    LanternScreen(
        lit = lit,
        oil = oil,
        onLight10 = {
            if (oil > 0) {
                repeat(10) { lit++ }
                oil--
            }
        },
        onAddOil = { oil++ },
    )
    // spellbook:end
}

@Composable
fun LanternScreen(
    lit: Int,
    oil: Int,
    onLight10: () -> Unit,
    onAddOil: () -> Unit,
) {
    Column(
        modifier = Modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text("$lit", style = MaterialTheme.typography.displayLarge)
        Text("lanterns lit")
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Button(onClick = onLight10, enabled = oil > 0) { Text("Light 10") }
            Button(onClick = onAddOil) { Text("Add oil") }
        }
        if (oil <= 3) {
            AssistChip(onClick = {}, label = { Text("Oil running low!") })
        }
    }
}